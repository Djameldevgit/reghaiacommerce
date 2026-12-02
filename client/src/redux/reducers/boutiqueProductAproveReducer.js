// 📂 redux/reducers/boutiqueProductAproveReducer.js
// ✅ Solo acciones de aprobación/rechazo de productos (admin).

import { PRODUCT_APROVE_TYPES } from '../actions/boutiqueProductAproveAction';

const initialState = {
  pendingProducts: [],
  loading: false,
  error: null,
};

const boutiqueProductAproveReducer = (state = initialState, action) => {
  switch (action.type) {
    // ----------------------------------------------------------
    // LOADING
    // ----------------------------------------------------------
    case PRODUCT_APROVE_TYPES.LOADING_PRODUCT_APROVE:
      return { ...state, loading: !!action.payload };

    // ----------------------------------------------------------
    // LISTAR PENDIENTES
    // ----------------------------------------------------------
    case PRODUCT_APROVE_TYPES.GET_PENDING_PRODUCTS:
      return {
        ...state,
        pendingProducts: action.payload || [],
        error: null,
      };

    // ----------------------------------------------------------
    // APROBAR
    // ----------------------------------------------------------
    case PRODUCT_APROVE_TYPES.APROBAR_PRODUCT: {
      const { productId } = action.payload || {};
      if (!productId) return state;
      return {
        ...state,
        pendingProducts: state.pendingProducts.filter(
          (p) => p._id !== productId
        ),
      };
    }

    // ----------------------------------------------------------
    // RECHAZAR
    // ----------------------------------------------------------
    case PRODUCT_APROVE_TYPES.RECHAZAR_PRODUCT: {
      const { productId } = action.payload || {};
      if (!productId) return state;
      return {
        ...state,
        pendingProducts: state.pendingProducts.filter(
          (p) => p._id !== productId
        ),
      };
    }

    default:
      return state;
  }
};

export default boutiqueProductAproveReducer;