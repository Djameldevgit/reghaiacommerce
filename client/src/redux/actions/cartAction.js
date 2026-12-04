import { GLOBALTYPES } from './globalTypes'
import { putDataAPI, deleteDataAPI, getDataAPI } from '../../utils/fetchData'

// 🔄 Cargar carrito (mantiene compatibilidad si pasas token o toma auth del store)
export const loadCart = (token) => async (dispatch, getState) => {
  try {
    const authToken = token || getState().auth?.token
    if (!authToken) return

    dispatch({ type: GLOBALTYPES.LOADING_CART, payload: true })
    const res = await getDataAPI('cart', authToken)

    dispatch({
      type: GLOBALTYPES.LOAD_CART,
      payload: {
        items: res.data.items || [],
        boutiqueGroups: res.data.boutiqueGroups || [],
        totalPrice: res.data.totalPrice || 0,
        itemCount: res.data.itemCount || 0
      }
    })
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.msg || 'Error al cargar carrito' }
    })
  } finally {
    dispatch({ type: GLOBALTYPES.LOADING_CART, payload: false })
  }
}

// 🛒 Obtener carrito sincronizado desde el backend
export const getCart = () => async (dispatch, getState) => {
  try {
    const { auth } = getState()
    if (!auth?.token) return

    dispatch({ type: GLOBALTYPES.LOADING_CART, payload: true })
    const res = await getDataAPI('cart', auth.token)

    dispatch({
      type: GLOBALTYPES.GET_CART,
      payload: {
        items: res.data.items || [],
        boutiqueGroups: res.data.boutiqueGroups || [],
        totalPrice: res.data.totalPrice || 0,
        itemCount: res.data.itemCount || 0
      }
    })
  } catch (err) {
    console.error('Error getting cart:', err)
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.msg || 'Error al obtener el carrito' }
    })
  } finally {
    dispatch({ type: GLOBALTYPES.LOADING_CART, payload: false })
  }
}

// ➕ Agregar producto de boutique al carrito
export const buyProduct = ({ post, auth, quantity = 1, selectedVariant = null }) => async (dispatch) => {
  dispatch({ type: GLOBALTYPES.LOADING_CART, payload: true })

  try {
    const productId = post?._id || post?.productId || post?.postId
    if (!productId || typeof productId !== 'string' || productId.length !== 24) {
      throw new Error('ID de producto inválido')
    }

    await putDataAPI(`cart/add/${productId}`, { quantity, selectedVariant }, auth.token)

    // Pedimos el carrito ya poblado y agrupado por boutique para que el estado sea 100% real
    const res = await getDataAPI('cart', auth.token)

    dispatch({
      type: GLOBALTYPES.ADD_TO_CART,
      payload: {
        items: res.data.items || [],
        boutiqueGroups: res.data.boutiqueGroups || [],
        totalPrice: res.data.totalPrice || 0,
        itemCount: res.data.itemCount || 0
      }
    })

    return true
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.msg || err.message || 'Error al agregar al carrito' }
    })
    return false
  } finally {
    dispatch({ type: GLOBALTYPES.LOADING_CART, payload: false })
  }
}

// 🔄 Actualizar cantidad de un producto en el carrito
export const updateCartItem = ({ post, auth, quantity }) => async (dispatch) => {
  dispatch({ type: GLOBALTYPES.LOADING_CART, payload: true })

  try {
    const productId = post?._id || post?.productId || post?.postId
    if (!productId || typeof productId !== 'string' || productId.length !== 24) {
      throw new Error('ID de producto inválido')
    }

    await putDataAPI(`cart/update/${productId}`, { quantity }, auth.token)

    // Refresca el carrito poblado y recalculado por el servidor
    const res = await getDataAPI('cart', auth.token)

    dispatch({
      type: GLOBALTYPES.UPDATE_CART_ITEM,
      payload: {
        items: res.data.items || [],
        boutiqueGroups: res.data.boutiqueGroups || [],
        totalPrice: res.data.totalPrice || 0,
        itemCount: res.data.itemCount || 0
      }
    })

    return true
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: { error: err.response?.data?.msg || err.message || 'Error al actualizar cantidad' }
    })
    return false
  } finally {
    dispatch({ type: GLOBALTYPES.LOADING_CART, payload: false })
  }
}

// 🗑️ Eliminar producto del carrito
export const removeFromCart = ({ postId, auth }) => async (dispatch) => {
  try {
    const cleanId = typeof postId === 'object' ? (postId._id || postId.product?._id) : postId

    if (!cleanId || typeof cleanId !== 'string' || cleanId.length !== 24) {
      throw new Error(`ID inválido: ${cleanId} (debe ser string de 24 caracteres)`)
    }

    dispatch({ type: GLOBALTYPES.LOADING_CART, payload: true })

    const encodedId = encodeURIComponent(cleanId)
    await deleteDataAPI(`cart/remove/${encodedId}`, auth.token)

    // Refresca items, boutiqueGroups, totalPrice e itemCount desde el backend
    const res = await getDataAPI('cart', auth.token)

    dispatch({
      type: GLOBALTYPES.REMOVE_FROM_CART,
      payload: {
        items: res.data.items || [],
        boutiqueGroups: res.data.boutiqueGroups || [],
        totalPrice: res.data.totalPrice || 0,
        itemCount: res.data.itemCount || 0
      }
    })

    return true
  } catch (err) {
    dispatch({
      type: GLOBALTYPES.ALERT,
      payload: {
        error: err.response?.data?.msg || err.message || 'Error al eliminar'
      }
    })
    return false
  } finally {
    dispatch({ type: GLOBALTYPES.LOADING_CART, payload: false })
  }
}