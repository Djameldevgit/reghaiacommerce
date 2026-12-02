// redux/actions/boutiqueProductAproveAction.js
// ✅ Rutas alineadas con routes/boutiqueProductRoutes.js

import { GLOBALTYPES } from './globalTypes';
import {
  getDataAPI,
  putDataAPI,      // ⚠️ asegúrate de tener este helper, o usa patchDataAPI
  deleteDataAPI,
} from '../../utils/fetchData';
import { createNotify } from './notifyAction';

export const PRODUCT_APROVE_TYPES = {
  GET_PENDING_PRODUCTS: 'GET_PENDING_PRODUCTS',
  APROBAR_PRODUCT: 'APROBAR_PRODUCT',
  RECHAZAR_PRODUCT: 'RECHAZAR_PRODUCT',
  LOADING_PRODUCT_APROVE: 'LOADING_PRODUCT_APROVE',
};

// ============================================================
// 📥 LISTAR PENDIENTES  →  GET /admin/boutique-products/pendientes
// ============================================================
export const getPendingProducts = (auth) => async (dispatch) => {
  try {
    dispatch({ type: PRODUCT_APROVE_TYPES.LOADING_PRODUCT_APROVE, payload: true });

    if (!auth?.token) throw new Error('Veuillez vous reconnecter');

    const res = await getDataAPI('admin/boutique-products/pendientes', auth.token);

    // Acepta varios shapes de respuesta del backend
    const list =
      res.data.products ||
      res.data.productos ||
      res.data.boutiqueProducts ||
      (Array.isArray(res.data) ? res.data : []);

    dispatch({
      type: PRODUCT_APROVE_TYPES.GET_PENDING_PRODUCTS,
      payload: list,
    });

    return res.data;
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message },
    });
    throw err;
  } finally {
    dispatch({ type: PRODUCT_APROVE_TYPES.LOADING_PRODUCT_APROVE, payload: false });
  }
};

// ============================================================
// ✅ APROBAR  →  PUT /admin/boutique-products/aprobar/:id
// ============================================================
export const aprobarProduct = ({ productId, auth, socket }) => async (dispatch) => {
  try {
    dispatch({ type: GLOBALTYPES.ALERT, payload: { loading: true } });

    if (!auth?.token) throw new Error('Veuillez vous reconnecter');

    // El backend tiene router.put(...), así que usamos putDataAPI
    const res = await putDataAPI(
      `admin/boutique-products/aprobar/${productId}`,
      {}, // sin body
      auth.token
    );

    const product =
      res.data?.product ||
      res.data?.producto ||
      res.data?.boutiqueProduct ||
      null;

    dispatch({
      type: PRODUCT_APROVE_TYPES.APROBAR_PRODUCT,
      payload: { productId, product },
    });

    // 🔔 Notificar al dueño
    const ownerId =
      product?.user?._id ||
      product?.user ||
      product?.boutique?.user?._id ||
      product?.boutique?.user;

    if (ownerId) {
      const msg = {
        id: auth.user._id,
        text: '✅ Votre produit a été approuvé et est maintenant visible',
        recipients: [ownerId],
        url: `/product/${productId}`,
        content: product?.title || '',
        image: product?.images?.[0]?.url,
        type: 'product',
      };
      dispatch(createNotify({ msg, auth, socket }));
    }

    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { success: '✅ Produit approuvé avec succès!' },
    });

    return res.data;
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message },
    });
    throw err;
  } finally {
    dispatch({ type: GLOBALTYPES.ALERT, payload: { loading: false } });
  }
};

// ============================================================
// ❌ RECHAZAR  →  DELETE /admin/boutique-products/rechazar/:id
// ============================================================
export const rechazarProduct = ({ productId, reason, auth, socket }) => async (dispatch) => {
  try {
    dispatch({ type: GLOBALTYPES.ALERT, payload: { loading: true } });

    if (!auth?.token) throw new Error('Veuillez vous reconnecter');

    // ⚠️ El backend usa router.delete → usamos deleteDataAPI, NO patch/put
    // Si quieres mandar la razón al backend, y deleteDataAPI no acepta body,
    // tendrás que cambiar el backend a PATCH o usar query params:
    // `admin/boutique-products/rechazar/${productId}?reason=${encodeURIComponent(reason || '')}`
    const url = reason
      ? `admin/boutique-products/rechazar/${productId}?reason=${encodeURIComponent(reason)}`
      : `admin/boutique-products/rechazar/${productId}`;

    const res = await deleteDataAPI(url, auth.token);

    const product =
      res.data?.product ||
      res.data?.producto ||
      res.data?.boutiqueProduct ||
      null;

    dispatch({
      type: PRODUCT_APROVE_TYPES.RECHAZAR_PRODUCT,
      payload: { productId, reason },
    });

    // 🔔 Notificar al dueño
    const ownerId =
      product?.user?._id ||
      product?.user ||
      product?.boutique?.user?._id ||
      product?.boutique?.user;

    if (ownerId) {
      const msg = {
        id: auth.user._id,
        text: `❌ Votre produit a été rejeté${reason ? `: ${reason}` : ''}`,
        recipients: [ownerId],
        url: `/product/${productId}`,
        content: product?.title || '',
        image: product?.images?.[0]?.url,
        type: 'product',
      };
      dispatch(createNotify({ msg, auth, socket }));
    }

    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { success: '✅ Produit rejeté' },
    });

    return res.data;
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message },
    });
    throw err;
  } finally {
    dispatch({ type: GLOBALTYPES.ALERT, payload: { loading: false } });
  }
};