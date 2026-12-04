import { GLOBALTYPES } from '../actions/globalTypes'

const initialState = {
  items: [],
  boutiqueGroups: [],
  totalPrice: 0,
  itemCount: 0,
  loading: false
}

const cartReducer = (state = initialState, action) => {
  switch (action.type) {
    case GLOBALTYPES.LOADING_CART:
      return {
        ...state,
        loading: action.payload
      }

    case GLOBALTYPES.LOAD_CART:
    case GLOBALTYPES.GET_CART:
    case GLOBALTYPES.ADD_TO_CART:
    case GLOBALTYPES.UPDATE_CART_ITEM:
    case GLOBALTYPES.REMOVE_FROM_CART:
      return {
        ...state,
        items: action.payload.items ?? state.items,
        boutiqueGroups: action.payload.boutiqueGroups ?? state.boutiqueGroups,
        totalPrice: action.payload.totalPrice ?? state.totalPrice,
        itemCount: action.payload.itemCount ?? state.itemCount,
        loading: false
      }

    default:
      return state
  }
}

export default cartReducer