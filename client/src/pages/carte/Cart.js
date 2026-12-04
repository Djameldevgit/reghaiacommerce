// src/pages/cart/Cart.jsx
import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useHistory } from 'react-router-dom';
import {
  FaTrashAlt,
  FaShoppingCart,
  FaPlus,
  FaMinus,
  FaStore,
  FaMoneyBillWave,
  FaUniversity,
  FaCopy
} from 'react-icons/fa';
import {   getCart , removeFromCart, updateCartItem, buyProduct} from '../../redux/actions/cartAction';
import { GLOBALTYPES } from '../../redux/actions/globalTypes';
 
const Cart = () => {
  const dispatch = useDispatch();
  const history = useHistory();
  const { auth, cart } = useSelector((state) => state);

  const [updatingId, setUpdatingId] = useState(null);
  const [draftQtyById, setDraftQtyById] = useState({});
  const [selectedPaymentByBoutique, setSelectedPaymentByBoutique] = useState({});
  const [selectedZoneByBoutique, setSelectedZoneByBoutique] = useState({});

  useEffect(() => {
    if (auth?.token) {
      dispatch(getCart());
    }
  }, [auth?.token, dispatch]);

  const getProductId = (item) => {
    if (!item) return '';
    if (typeof item.product === 'object' && item.product?._id) return item.product._id.toString();
    if (typeof item.product === 'string') return item.product;
    return (item.postId || item._id || '').toString();
  };

  const getBoutiqueId = (boutiqueOrId) => {
    if (!boutiqueOrId) return '';
    if (typeof boutiqueOrId === 'object' && boutiqueOrId?._id) return boutiqueOrId._id.toString();
    return boutiqueOrId.toString();
  };

  const commitQuantity = async (productId, rawQty, minOrder = 1, maxStock) => {
    if (!productId || !auth?.token) return;
    const parsed = parseInt(rawQty, 10);
    const minAllowed = Math.max(1, Number(minOrder) || 1);

    if (Number.isNaN(parsed) || parsed < 1) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'La quantité doit être au moins 1' }
      });
      return;
    }

    if (parsed < minAllowed) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: `Commande minimum: ${minAllowed}` }
      });
      return;
    }

    if (typeof maxStock === 'number' && maxStock > 0 && parsed > maxStock) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: `Stock maximum disponible: ${maxStock}` }
      });
      return;
    }

    setUpdatingId(productId);
    try {
      await dispatch(
        updateCartItem({
          post: { _id: productId },
          auth,
          quantity: parsed
        })
      );
      setDraftQtyById((prev) => {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDuplicateOne = async (item, maxStock) => {
    const productId = getProductId(item);
    const currentQty = Number(item.quantity || 1);
    if (!productId || !auth?.token) return;

    if (typeof maxStock === 'number' && maxStock > 0 && currentQty + 1 > maxStock) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: `Stock maximum atteint (${maxStock})` }
      });
      return;
    }

    setUpdatingId(productId);
    try {
      await dispatch(
        buyProduct({
          post: { _id: productId, price: item.unitPrice ?? item.product?.price ?? 0 },
          auth,
          quantity: 1,
          selectedVariant: item.selectedVariant || null
        })
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRemove = async (productId) => {
    if (!productId || !auth?.token) return;
    setUpdatingId(productId);
    try {
      await dispatch(removeFromCart({ postId: productId, auth }));
    } finally {
      setUpdatingId(null);
    }
  };

  const getImageSrc = (product) => {
    if (!product) return null;
    if (Array.isArray(product.images) && product.images.length > 0) {
      const first = product.images[0];
      if (typeof first === 'object' && first.url) return first.url;
      if (typeof first === 'string') return first;
    }
    return null;
  };

  if (!auth?.token) {
    return (
      <div className="container py-5 text-center">
        <h3 className="mb-3">Veuillez vous connecter</h3>
        <Link to="/login" className="btn btn-primary">
          Se connecter
        </Link>
      </div>
    );
  }

  if (cart.loading && (!cart.items || cart.items.length === 0)) {
    return (
      <div className="container py-5 text-center">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Chargement...</span>
        </div>
        <p className="mt-2 text-muted">Chargement du panier...</p>
      </div>
    );
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="container py-5 text-center cart-empty">
        <FaShoppingCart size={72} className="text-muted mb-3" />
        <h4 className="mb-3">Votre panier est vide</h4>
        <p className="text-muted mb-4">
          Ajoutez des produits depuis les boutiques actives pour passer commande.
        </p>
        <Link to="/" className="btn btn-primary">
          Découvrir les boutiques
        </Link>
      </div>
    );
  }

  const groups =
    cart.boutiqueGroups && cart.boutiqueGroups.length > 0
      ? cart.boutiqueGroups
      : Object.values(
          cart.items.reduce((acc, item) => {
            const bId = getBoutiqueId(item.boutique || item.product?.boutique) || 'boutique';
            if (!acc[bId]) {
              acc[bId] = {
                boutique: typeof item.boutique === 'object' ? item.boutique : { _id: bId, nom_boutique: 'Boutique' },
                items: [],
                subtotal: 0
              };
            }
            const unitPrice = Number(item.unitPrice ?? item.product?.price ?? 0);
            acc[bId].items.push(item);
            acc[bId].subtotal += unitPrice * Number(item.quantity || 1);
            return acc;
          }, {})
        );

  const totalItems =
    cart.itemCount || cart.items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);

  const totalProductsPrice = cart.items.reduce((sum, item) => {
    const unitPrice = Number(item.unitPrice ?? item.product?.price ?? 0);
    return sum + unitPrice * Number(item.quantity || 1);
  }, 0);

  const totalDeliveryFee = groups.reduce((sum, group) => {
    const bId = getBoutiqueId(group.boutique);
    const zones = group.boutique?.deliveryZones || [];
    const chosenZone = selectedZoneByBoutique[bId];
    const zoneObj = zones.find((z) => z.commune === chosenZone);
    return sum + Number(zoneObj?.fee || 0);
  }, 0);

  const grandTotal = totalProductsPrice + totalDeliveryFee;

  const hasUnavailable = cart.items.some((item) => {
    const prod = typeof item.product === 'object' ? item.product : null;
    return prod && (prod.isActive === false || prod.pendiente === true || (typeof prod.stock === 'number' && prod.stock <= 0));
  });

  const handleConfirmBoutiqueOrders = () => {
    if (hasUnavailable) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'Certains articles ne sont plus disponibles. Retirez-les pour continuer.' }
      });
      return;
    }

    const ordersPayload = groups.map((group) => {
      const bId = getBoutiqueId(group.boutique);
      const zones = group.boutique?.deliveryZones || [];
      const chosenZone = selectedZoneByBoutique[bId] || (zones[0]?.commune || '');
      const zoneObj = zones.find((z) => z.commune === chosenZone);
      const deliveryFee = Number(zoneObj?.fee || 0);

      const codEnabled = group.boutique?.paymentMethods?.cod !== false;
      const ccpEnabled = Boolean(group.boutique?.paymentMethods?.ccp?.enabled);
      const defaultMethod = codEnabled ? 'cod' : ccpEnabled ? 'ccp' : 'cod';

      return {
        boutiqueId: bId,
        boutiqueName: group.boutique?.nom_boutique || 'Boutique',
        paymentMethod: selectedPaymentByBoutique[bId] || defaultMethod,
        ccpInfo: ccpEnabled ? group.boutique.paymentMethods.ccp : null,
        deliveryCommune: chosenZone,
        deliveryFee,
        itemsSubtotal: Number(group.subtotal || 0),
        orderTotal: Number(group.subtotal || 0) + deliveryFee,
        items: group.items.map((it) => ({
          productId: getProductId(it),
          quantity: Number(it.quantity || 1),
          unitPrice: Number(it.unitPrice ?? it.product?.price ?? 0),
          selectedVariant: it.selectedVariant || null
        }))
      };
    });

    history.push({
      pathname: '/checkout-boutique',
      state: { ordersPayload, grandTotal }
    });
  };

  return (
    <div className="container py-4 cart-page">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2 className="mb-0">🛒 Mon panier boutique</h2>
        <span className="badge bg-primary rounded-pill fs-6">{totalItems} article(s)</span>
      </div>

      {hasUnavailable && (
        <div className="alert alert-warning" role="alert">
          Certains produits ne sont plus en stock ou sont inactifs. Veuillez les retirer avant de continuer.
        </div>
      )}

      <div className="row g-4">
        <div className="col-lg-8">
          {groups.map((group) => {
            const bId = getBoutiqueId(group.boutique);
            const boutiqueName = group.boutique?.nom_boutique || 'Boutique';
            const codEnabled = group.boutique?.paymentMethods?.cod !== false;
            const ccpEnabled = Boolean(group.boutique?.paymentMethods?.ccp?.enabled);
            const zones = group.boutique?.deliveryZones || [];
            const chosenZone = selectedZoneByBoutique[bId] || (zones[0]?.commune || '');
            const zoneObj = zones.find((z) => z.commune === chosenZone);
            const feeForBoutique = Number(zoneObj?.fee || 0);
            const chosenPayment =
              selectedPaymentByBoutique[bId] || (codEnabled ? 'cod' : ccpEnabled ? 'ccp' : 'cod');

            return (
              <div key={bId} className="card shadow-sm border-0 mb-4">
                <div className="card-header bg-light d-flex flex-wrap justify-content-between align-items-center gap-2 py-3">
                  <div className="d-flex align-items-center gap-2">
                    <FaStore className="text-primary" />
                    <strong>{boutiqueName}</strong>
                    {group.boutique?.proprietaire?.wilaya && (
                      <span className="badge bg-secondary-subtle text-dark border">
                        {group.boutique.proprietaire.wilaya}
                      </span>
                    )}
                  </div>
                  <span className="small text-muted">
                    Sous-total boutique: <strong>{Number(group.subtotal || 0).toLocaleString()} DA</strong>
                  </span>
                </div>

                <ul className="list-group list-group-flush">
                  {group.items.map((item, idx) => {
                    const prod = typeof item.product === 'object' ? item.product : null;
                    const productId = getProductId(item) || `${bId}-${idx}`;
                    const title = prod?.title || item.title || 'Produit';
                    const unitPrice = Number(item.unitPrice ?? prod?.price ?? 0);
                    const qty = Number(item.quantity || 1);
                    const draftQty = draftQtyById[productId] !== undefined ? draftQtyById[productId] : qty;
                    const minOrder = prod?.minOrder || 1;
                    const maxStock = typeof prod?.stock === 'number' ? prod.stock : undefined;
                    const isSoldOut = typeof maxStock === 'number' && maxStock <= 0;
                    const imgSrc = getImageSrc(prod);
                    const isItemBusy = updatingId === productId;

                    return (
                      <li key={item._id || productId} className="list-group-item py-3">
                        <div className="row align-items-center g-2">
                          <div className="col-3 col-md-2 text-center">
                            {imgSrc ? (
                              <img
                                src={imgSrc}
                                alt={title}
                                className="img-fluid rounded cart-item-image"
                                style={{ maxHeight: '70px', objectFit: 'cover' }}
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = '/uploads/placeholder.jpg';
                                }}
                              />
                            ) : (
                              <div
                                className="bg-light rounded d-flex align-items-center justify-content-center"
                                style={{ height: '70px' }}
                              >
                                <span>📷</span>
                              </div>
                            )}
                          </div>

                          <div className="col-9 col-md-4">
                            <div className="fw-semibold">{title}</div>
                            <div className="small text-muted">
                              {unitPrice.toLocaleString()} DA / {prod?.unite || 'unité'}
                            </div>
                            {maxStock !== undefined && (
                              <div className="small text-muted">
                                Stock: {maxStock} {minOrder > 1 ? `· Min: ${minOrder}` : ''}
                              </div>
                            )}
                            {item.selectedVariant && (
                              <div className="small text-info">
                                Variante:{' '}
                                {typeof item.selectedVariant === 'object'
                                  ? JSON.stringify(item.selectedVariant)
                                  : item.selectedVariant}
                              </div>
                            )}
                            {isSoldOut && <span className="badge bg-danger mt-1">Rupture de stock</span>}
                          </div>

                          <div className="col-12 col-md-6 text-md-end">
                            <div className="d-inline-flex align-items-center gap-1 flex-wrap justify-content-end">
                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm"
                                onClick={() => commitQuantity(productId, qty - 1, minOrder, maxStock)}
                                disabled={qty <= Math.max(1, minOrder) || isSoldOut || isItemBusy}
                                aria-label="Diminuer la quantité"
                              >
                                <FaMinus size={11} />
                              </button>

                              <input
                                type="number"
                                className="form-control form-control-sm text-center fw-bold"
                                style={{ width: '64px' }}
                                min={Math.max(1, minOrder)}
                                max={maxStock}
                                value={draftQty}
                                disabled={isSoldOut || isItemBusy}
                                onChange={(e) =>
                                  setDraftQtyById((prev) => ({
                                    ...prev,
                                    [productId]: e.target.value
                                  }))
                                }
                                onBlur={() => commitQuantity(productId, draftQty, minOrder, maxStock)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitQuantity(productId, draftQty, minOrder, maxStock);
                                  }
                                }}
                              />

                              <button
                                type="button"
                                className="btn btn-outline-secondary btn-sm"
                                onClick={() => commitQuantity(productId, qty + 1, minOrder, maxStock)}
                                disabled={isSoldOut || isItemBusy || (maxStock !== undefined && qty >= maxStock)}
                                aria-label="Augmenter la quantité"
                              >
                                <FaPlus size={11} />
                              </button>

                              <button
                                type="button"
                                className="btn btn-outline-primary btn-sm"
                                title="Ajouter +1 unité"
                                onClick={() => handleDuplicateOne(item, maxStock)}
                                disabled={isSoldOut || isItemBusy || (maxStock !== undefined && qty >= maxStock)}
                                aria-label="Ajouter une unité supplémentaire"
                              >
                                <FaCopy size={11} />
                              </button>

                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleRemove(productId)}
                                disabled={isItemBusy}
                                aria-label="Supprimer l'article"
                              >
                                {isItemBusy ? (
                                  <span className="spinner-border spinner-border-sm" role="status" />
                                ) : (
                                  <FaTrashAlt size={12} />
                                )}
                              </button>
                            </div>

                            <div className="small mt-1">
                              Total: <strong>{(unitPrice * qty).toLocaleString()} DA</strong>
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>

                <div className="card-footer bg-white py-3">
                  <div className="row g-2 align-items-center">
                    {zones.length > 0 && (
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold mb-1">Zone de livraison</label>
                        <select
                          className="form-select form-select-sm"
                          value={chosenZone}
                          onChange={(e) =>
                            setSelectedZoneByBoutique((prev) => ({
                              ...prev,
                              [bId]: e.target.value
                            }))
                          }
                        >
                          {zones.map((z) => (
                            <option key={z.commune} value={z.commune}>
                              {z.commune} (
                              {Number(z.fee || 0) === 0
                                ? 'Gratuit'
                                : `${Number(z.fee).toLocaleString()} DA`}
                              )
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    <div className={zones.length > 0 ? 'col-md-6' : 'col-md-12'}>
                      <label className="form-label small fw-semibold mb-1">
                        Paiement direct à la boutique
                      </label>
                      <div className="d-flex flex-wrap gap-2">
                        {codEnabled && (
                          <button
                            type="button"
                            className={`btn btn-sm d-flex align-items-center gap-1 ${
                              chosenPayment === 'cod' ? 'btn-success' : 'btn-outline-success'
                            }`}
                            onClick={() =>
                              setSelectedPaymentByBoutique((prev) => ({ ...prev, [bId]: 'cod' }))
                            }
                          >
                            <FaMoneyBillWave size={13} />
                            <span>À la livraison (COD)</span>
                          </button>
                        )}

                        {ccpEnabled && (
                          <button
                            type="button"
                            className={`btn btn-sm d-flex align-items-center gap-1 ${
                              chosenPayment === 'ccp' ? 'btn-primary' : 'btn-outline-primary'
                            }`}
                            onClick={() =>
                              setSelectedPaymentByBoutique((prev) => ({ ...prev, [bId]: 'ccp' }))
                            }
                          >
                            <FaUniversity size={13} />
                            <span>CCP / BaridiMob</span>
                          </button>
                        )}
                      </div>
                      {feeForBoutique > 0 && (
                        <div className="form-text">
                          Livraison estimée: <strong>{feeForBoutique.toLocaleString()} DA</strong>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="col-lg-4">
          <div className="card shadow-sm border-0 sticky-top" style={{ top: '80px' }}>
            <div className="card-body">
              <h5 className="card-title mb-3">Résumé de la commande</h5>
              <hr />

              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Boutiques</span>
                <strong>{groups.length}</strong>
              </div>

              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Articles</span>
                <strong>{totalItems}</strong>
              </div>

              <div className="d-flex justify-content-between mb-2">
                <span className="text-muted">Sous-total produits</span>
                <strong>{totalProductsPrice.toLocaleString()} DA</strong>
              </div>

              <div className="d-flex justify-content-between mb-3">
                <span className="text-muted">Livraison estimée</span>
                <strong>{totalDeliveryFee.toLocaleString()} DA</strong>
              </div>

              <hr />

              <div className="d-flex justify-content-between align-items-center mb-3 fs-5 fw-bold">
                <span>Total estimé</span>
                <span className="text-success">{grandTotal.toLocaleString()} DA</span>
              </div>

              <button
                type="button"
                className="btn btn-success w-100 py-2 fw-semibold"
                disabled={hasUnavailable || cart.loading || totalItems === 0}
                onClick={handleConfirmBoutiqueOrders}
              >
                Confirmer la commande
              </button>

              <p className="text-muted small mt-3 mb-0">
                Le règlement s’effectue directement avec chaque boutique (paiement à la livraison ou CCP/BaridiMob).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;