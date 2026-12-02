// 📂 redux/reducers/boutiqueProductReducer.js
// ✅ Solo CRUD / listado / detalle / relacionados.
// ❌ La aprobación vive en boutiqueProductAproveReducer.js

import { BOUTIQUE_PRODUCT_TYPES } from '../actions/boutiqueProductAction';

// Forma por defecto de una página paginada
const emptyPage = () => ({
  products: [],
  total: 0,
  page: 1,
  totalPages: 1,
  hasMore: true,
});

const initialState = {
  // { [boutiqueId]: { products, total, page, totalPages, hasMore } }
  products: {},

  // Productos del usuario logueado
  userProducts: {
    products: [],
    total: 0,
    page: 1,
    totalPages: 1,
    hasMore: true,
  },

  // Detalle
  currentProduct: null,

  // Relacionados
  sameBoutiqueProducts: [],
  similarProducts: [],

  // Loading por dominio
  loading: {
    boutique: false,
    user: false,
    detail: false,
    sameBoutique: false,
    similar: false,
  },

  error: null,
};

// Normaliza un boutiqueId que puede venir como string, ObjectId u objeto poblado
const normalizeBoutiqueId = (value) => {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'object' && value._id) return value._id;
  return value;
};

const boutiqueProductReducer = (state = initialState, action) => {
  switch (action.type) {
    // ----------------------------------------------------------
    // LOADING
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.LOADING_BOUTIQUE_PRODUCTS:
      return {
        ...state,
        loading: { ...state.loading, boutique: !!action.payload },
      };

    // ----------------------------------------------------------
    // LISTADO POR BOUTIQUE (paginado)
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.GET_BOUTIQUE_PRODUCTS: {
      const {
        boutiqueId,
        products = [],
        total = 0,
        page = 1,
        totalPages = 1,
        hasMore,
        reset = false,
      } = action.payload || {};

      const id = normalizeBoutiqueId(boutiqueId);
      if (!id) return state;

      const existing = state.products[id] || emptyPage();
      const shouldReset = reset || page === 1;
      const newProducts = shouldReset
        ? [...products]
        : [...existing.products, ...products];

      return {
        ...state,
        products: {
          ...state.products,
          [id]: {
            products: newProducts,
            total,
            page,
            totalPages,
            hasMore: hasMore !== undefined ? hasMore : page < totalPages,
          },
        },
        loading: { ...state.loading, boutique: false },
        error: null,
      };
    }

    // ----------------------------------------------------------
    // PRODUCTOS DEL USUARIO LOGUEADO
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.GET_USER_PRODUCTS: {
      const payload = action.payload || {};
      return {
        ...state,
        userProducts: {
          products: payload.products || [],
          total: payload.total || 0,
          page: payload.page || 1,
          totalPages: payload.totalPages || 1,
          hasMore:
            payload.hasMore !== undefined
              ? payload.hasMore
              : (payload.page || 1) < (payload.totalPages || 1),
        },
        loading: { ...state.loading, user: false },
        error: null,
      };
    }

    // ----------------------------------------------------------
    // ADD
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.ADD_BOUTIQUE_PRODUCT: {
      const product = action.payload?.product || action.payload;
      const id = normalizeBoutiqueId(
        action.payload?.boutiqueId || product?.boutique
      );

      if (!id || !product?._id) return state;

      const currentProducts = state.products[id] || emptyPage();
      const alreadyInBoutique = currentProducts.products.some(
        (p) => p._id === product._id
      );
      const alreadyInUser = state.userProducts.products.some(
        (p) => p._id === product._id
      );

      return {
        ...state,
        products: {
          ...state.products,
          [id]: {
            ...currentProducts,
            products: alreadyInBoutique
              ? currentProducts.products
              : [product, ...currentProducts.products],
            total: alreadyInBoutique
              ? currentProducts.total
              : (currentProducts.total || 0) + 1,
          },
        },
        userProducts: {
          ...state.userProducts,
          products: alreadyInUser
            ? state.userProducts.products
            : [product, ...state.userProducts.products],
          total: alreadyInUser
            ? state.userProducts.total
            : state.userProducts.total + 1,
        },
      };
    }

    // ----------------------------------------------------------
    // DELETE
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.DELETE_BOUTIQUE_PRODUCT: {
      const { boutiqueId, productId } = action.payload || {};
      const id = normalizeBoutiqueId(boutiqueId);
      if (!id || !productId) return state;

      const currentProducts = state.products[id] || emptyPage();

      return {
        ...state,
        products: {
          ...state.products,
          [id]: {
            ...currentProducts,
            products: currentProducts.products.filter(
              (p) => p._id !== productId
            ),
            total: Math.max(0, (currentProducts.total || 0) - 1),
          },
        },
        userProducts: {
          ...state.userProducts,
          products: state.userProducts.products.filter(
            (p) => p._id !== productId
          ),
          total: Math.max(0, state.userProducts.total - 1),
        },
        // Si estabas viendo el detalle del producto borrado, lo limpiamos
        currentProduct:
          state.currentProduct?._id === productId
            ? null
            : state.currentProduct,
        sameBoutiqueProducts: state.sameBoutiqueProducts.filter(
          (p) => p._id !== productId
        ),
        similarProducts: state.similarProducts.filter(
          (p) => p._id !== productId
        ),
      };
    }

    // ----------------------------------------------------------
    // UPDATE
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.UPDATE_BOUTIQUE_PRODUCT: {
      const { product } = action.payload || {};
      const id = normalizeBoutiqueId(
        action.payload?.boutiqueId || product?.boutique
      );

      if (!id || !product?._id) return state;

      const currentProducts = state.products[id] || emptyPage();
      const patch = (p) => (p._id === product._id ? { ...p, ...product } : p);

      return {
        ...state,
        products: {
          ...state.products,
          [id]: {
            ...currentProducts,
            products: currentProducts.products.map(patch),
          },
        },
        userProducts: {
          ...state.userProducts,
          products: state.userProducts.products.map(patch),
        },
        currentProduct:
          state.currentProduct?._id === product._id
            ? { ...state.currentProduct, ...product }
            : state.currentProduct,
        sameBoutiqueProducts: state.sameBoutiqueProducts.map(patch),
        similarProducts: state.similarProducts.map(patch),
      };
    }

    // ----------------------------------------------------------
    // RESET DE UNA BOUTIQUE
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.RESET_BOUTIQUE_PRODUCTS: {
      const { boutiqueId } = action.payload || {};
      const id = normalizeBoutiqueId(boutiqueId);
      if (!id) return state;

      return {
        ...state,
        products: {
          ...state.products,
          [id]: emptyPage(),
        },
      };
    }

    // ----------------------------------------------------------
    // DETALLE
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.GET_BOUTIQUE_PRODUCT_DETAIL:
      return {
        ...state,
        currentProduct: action.payload || null,
        loading: { ...state.loading, detail: false },
        error: null,
      };

    case BOUTIQUE_PRODUCT_TYPES.CLEAR_BOUTIQUE_PRODUCT_DETAIL:
      return {
        ...state,
        currentProduct: null,
      };

    // ----------------------------------------------------------
    // RELACIONADOS
    // ----------------------------------------------------------
    case BOUTIQUE_PRODUCT_TYPES.GET_SAME_BOUTIQUE_PRODUCTS:
      return {
        ...state,
        sameBoutiqueProducts: action.payload || [],
        loading: { ...state.loading, sameBoutique: false },
      };

    case BOUTIQUE_PRODUCT_TYPES.GET_SIMILAR_PRODUCTS:
      return {
        ...state,
        similarProducts: action.payload || [],
        loading: { ...state.loading, similar: false },
      };

    default:
      return state;
  }
};

export default boutiqueProductReducer;