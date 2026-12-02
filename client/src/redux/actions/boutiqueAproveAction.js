// 📂 redux/actions/boutiqueAproveAction.js - VERSIÓN CON NOTIFICACIONES

import { GLOBALTYPES } from './globalTypes'
import { getDataAPI, putDataAPI, deleteDataAPI, patchDataAPI } from '../../utils/fetchData'
import { createNotify } from './notifyAction' // ✅ Importar createNotify

// 🔥 CORREGIDO: Nombre consistente (con doble P)
export const BOUTIQUE_APPROVE_TYPES = {
  LOADING: 'LOADING_BOUTIQUES',
  LOADING_BOUTIQUES: 'LOADING_BOUTIQUES',
  GET_BOUTIQUES_PENDIENTES: 'GET_BOUTIQUES_PENDIENTES',
  GET_PRODUCTS_PENDIENTES: 'GET_PRODUCTS_PENDIENTES',
  APROBAR_PRODUCT: 'APROBAR_PRODUCT',
  RECHAZAR_PRODUCT: 'RECHAZAR_PRODUCT',
  APPROVE_BOUTIQUE: 'APPROVE_BOUTIQUE',
  REJECT_BOUTIQUE: 'REJECT_BOUTIQUE',
  ACTIVATE_PAID_BOUTIQUE: 'ACTIVATE_PAID_BOUTIQUE',
  RESET: 'RESET_BOUTIQUES',
}

// ============================================
// RESET BOUTIQUES
// ============================================
export const resetBoutiques = () => (dispatch) => {
  dispatch({ type: BOUTIQUE_APPROVE_TYPES.RESET });
};

// ============================================
// 🔥 PRODUCTOS DE BOUTIQUE PENDIENTES
// ============================================

// GET PRODUCTOS PENDIENTES
export const getProductsPendientes = (token, page = 1, limit = 10, filters = {}) => async (dispatch) => {
  try {
    console.log('🔥 getProductsPendientes llamado');
    dispatch({ type: BOUTIQUE_APPROVE_TYPES.LOADING, payload: true });

    let url = `admin/boutique-products/pendientes?page=${page}&limit=${limit}`;
    if (filters.categorie) {
      url += `&categorie=${encodeURIComponent(filters.categorie)}`;
    }
    if (filters.boutiqueId) {
      url += `&boutiqueId=${filters.boutiqueId}`;
    }

    const res = await getDataAPI(url, token);

    console.log('✅ Productos pendientes recibidos:', res.data);

    dispatch({
      type: BOUTIQUE_APPROVE_TYPES.GET_PRODUCTS_PENDIENTES,
      payload: {
        products: res.data.products || [],
        total: res.data.total || 0,
        page: res.data.page || page,
        limit: res.data.limit || limit,
        totalPages: res.data.totalPages || 1,
        hasMore: res.data.hasMore || false
      }
    });

    dispatch({ type: BOUTIQUE_APPROVE_TYPES.LOADING, payload: false });
  } catch (err) {
    console.error('❌ Error getProductsPendientes:', err);
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message }
    });
    dispatch({ type: BOUTIQUE_APPROVE_TYPES.LOADING, payload: false });
  }
};

// APROBAR PRODUCTO CON NOTIFICACIÓN
export const aprobarProducto = (id, token, auth, socket, productData) => async (dispatch) => {
  try {
    console.log('✅ aprobarProducto llamado:', id);

    const res = await putDataAPI(`admin/boutiques/aprobar/${id}`, {}, token);

    dispatch({
      type: BOUTIQUE_APPROVE_TYPES.APROBAR_PRODUCT,
      payload: { id }
    });

    // ✅ Enviar notificación al dueño del producto
    const product = res.data.product || productData;
    if (product && product.user?._id) {
      const msg = {
        id: auth.user._id,
        text: '✅ Votre produit a été approuvé par l\'administrateur',
        recipients: [product.user._id],
        url: `/product/${product._id}`,
        content: product.title,
        image: product.images?.[0]?.url,
        type: 'product'
      };
      
      dispatch(createNotify({ msg, auth, socket }));
    }

    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { success: res.data.message || 'Produit approuvé avec succès' }
    });

    return { success: true, data: res.data };
  } catch (err) {
    console.error('❌ Error aprobarProducto:', err);
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message }
    });
    return { success: false, error: err.message };
  }
};

// RECHAZAR PRODUCTO CON NOTIFICACIÓN
export const rechazarProducto = (id, token, auth, socket, productData) => async (dispatch) => {
  try {
    console.log('🗑️ rechazarProducto llamado:', id);

    const res = await deleteDataAPI(`admin/boutique-products/rechazar/${id}`, token);

    dispatch({
      type: BOUTIQUE_APPROVE_TYPES.RECHAZAR_PRODUCT,
      payload: { id }
    });

    // ✅ Enviar notificación al dueño del producto
    const product = res.data.product || productData;
    if (product && product.user?._id) {
      const msg = {
        id: auth.user._id,
        text: '❌ Votre produit a été rejeté par l\'administrateur',
        recipients: [product.user._id],
        url: `/product/${product._id}`,
        content: product.title,
        image: product.images?.[0]?.url,
        type: 'product'
      };
      
      dispatch(createNotify({ msg, auth, socket }));
    }

    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { success: res.data.message || 'Produit rejeté' }
    });

    return { success: true, data: res.data };
  } catch (err) {
    console.error('❌ Error rechazarProducto:', err);
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message }
    });
    return { success: false, error: err.message };
  }
};

// ============================================
// 🔥 BOUTIQUES PENDIENTES
// ============================================
export const getBoutiquesPendientes = (token, page = 1, limit = 10) => async (dispatch) => {
  try {
    dispatch({ type: BOUTIQUE_APPROVE_TYPES.LOADING_BOUTIQUES, payload: true });

    const res = await getDataAPI(`admin/boutiques/pendientes?page=${page}&limit=${limit}`, token);

    console.log('✅ Boutiques pendientes recibidas:', res.data);

    dispatch({
      type: BOUTIQUE_APPROVE_TYPES.GET_BOUTIQUES_PENDIENTES,
      payload: {
        boutiques: res.data.boutiques || [],
        total: res.data.total || 0,
        page: res.data.page || page,
        totalPages: res.data.totalPages || 1
      }
    });

    return res.data;

  } catch (err) {
    console.error('❌ Error en getBoutiquesPendientes:', err);
    return { success: false, error: err.message };
  } finally {
    dispatch({ type: BOUTIQUE_APPROVE_TYPES.LOADING_BOUTIQUES, payload: false });
  }
};

// ============================================
// APROBAR BOUTIQUE CON NOTIFICACIÓN
// ============================================
 

 
 // ============================================
// APROBAR BOUTIQUE CON NOTIFICACIÓN
// ============================================
export const aprobarBoutique = (boutiqueId, token, auth, socket, boutiqueData) => async (dispatch) => {
  try {
    // ✅ FIX: normalizar ID a string SIEMPRE
    const normalizedId = String(boutiqueId);

    const res = await patchDataAPI(`admin/boutiques/aprobar/${normalizedId}`, {}, token);

    // ✅ Reducer primero
    dispatch({
      type: BOUTIQUE_APPROVE_TYPES.APPROVE_BOUTIQUE,
      payload: normalizedId,
    });

    // ✅ Notificación (con protección)
    const boutique = res.data.boutique || boutiqueData;
    if (auth?.user?._id && boutique?.user?._id && socket) {
      const msg = {
        id: auth.user._id,
        text:
          boutique.plan === 'gratuit'
            ? '✅ Votre boutique a été approuvée et est maintenant visible'
            : '✅ Votre boutique a été approuvée. En attente de paiement pour activation',
        recipients: [boutique.user._id],
        url: `/boutique/${boutique._id}`,
        content: boutique.nom_boutique,
        image: boutique.images?.[0]?.url,
        type: 'boutique',
      };
      dispatch(createNotify({ msg, auth, socket })).catch((e) =>
        console.warn('⚠️ Notif aprobarBoutique falló:', e.message)
      );
    }

    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { success: res.data.message || 'Boutique approuvée avec succès' },
    });

    return { success: true, data: res.data };
  } catch (err) {
    console.error('❌ Error en aprobarBoutique:', err);
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message },
    });
    return { success: false, error: err.message };
  }
};

// ============================================
// ACTIVAR BOUTIQUE DE PAGO
// ============================================
export const activatePaidBoutique = (boutiqueId, token, auth, socket, boutiqueData) => async (dispatch) => {
  try {
    const normalizedId = String(boutiqueId);

    const res = await patchDataAPI(`admin/boutiques/activar-pago/${normalizedId}`, {}, token);

    dispatch({
      type: BOUTIQUE_APPROVE_TYPES.ACTIVATE_PAID_BOUTIQUE,
      payload: normalizedId,
    });

    const boutique = res.data.boutique || boutiqueData;
    if (auth?.user?._id && boutique?.user?._id && socket) {
      const msg = {
        id: auth.user._id,
        text: '🎉 Paiement confirmé ! Votre boutique est maintenant active',
        recipients: [boutique.user._id],
        url: `/boutique/${boutique._id}`,
        content: boutique.nom_boutique,
        image: boutique.images?.[0]?.url,
        type: 'boutique',
      };
      dispatch(createNotify({ msg, auth, socket })).catch((e) =>
        console.warn('⚠️ Notif activatePaidBoutique falló:', e.message)
      );
    }

    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { success: res.data.message || 'Boutique activée avec succès après paiement' },
    });

    return { success: true, data: res.data };
  } catch (err) {
    console.error('❌ Error en activatePaidBoutique:', err);
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message },
    });
    return { success: false, error: err.message };
  }
};

// ============================================
// RECHAZAR BOUTIQUE
// ============================================
export const rechazarBoutique = (boutiqueId, token, auth, socket, boutiqueData) => async (dispatch) => {
  try {
    const normalizedId = String(boutiqueId);

    const res = await deleteDataAPI(`admin/boutiques/rechazar/${normalizedId}`, token);

    dispatch({
      type: BOUTIQUE_APPROVE_TYPES.REJECT_BOUTIQUE,
      payload: normalizedId,
    });

    const boutique = res.data.boutique || boutiqueData;
    if (auth?.user?._id && boutique?.user?._id && socket) {
      const msg = {
        id: auth.user._id,
        text: '❌ Votre boutique a été rejetée par l\'administrateur',
        recipients: [boutique.user._id],
        url: `/`,
        content: boutique.nom_boutique,
        image: boutique.images?.[0]?.url,
        type: 'boutique',
      };
      dispatch(createNotify({ msg, auth, socket })).catch((e) =>
        console.warn('⚠️ Notif rechazarBoutique falló:', e.message)
      );
    }

    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { success: res.data.message || 'Boutique rejetée avec succès' },
    });

    return { success: true, data: res.data };
  } catch (err) {
    console.error('❌ Error en rechazarBoutique:', err);
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.message || err.message },
    });
    return { success: false, error: err.message };
  }
};