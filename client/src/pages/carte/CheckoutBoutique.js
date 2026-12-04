// src/pages/cart/CheckoutBoutique.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useHistory, useLocation } from 'react-router-dom';
import {
  FaStore,
  FaMoneyBillWave,
  FaUniversity,
  FaCheckCircle,
  FaArrowLeft,
  FaMapMarkerAlt,
  FaPhoneAlt,
  FaUser
} from 'react-icons/fa';
import { getCart } from '../../redux/actions/cartAction';
import { postDataAPI } from '../../utils/fetchData';
import { GLOBALTYPES } from '../../redux/actions/globalTypes';
 
const getBoutiqueId = (boutiqueOrId) => {
  if (!boutiqueOrId) return '';
  if (typeof boutiqueOrId === 'object' && boutiqueOrId?._id) return boutiqueOrId._id.toString();
  return boutiqueOrId.toString();
};

const getProductId = (item) => {
  if (!item) return '';
  if (typeof item.product === 'object' && item.product?._id) return item.product._id.toString();
  if (typeof item.product === 'string') return item.product;
  return (item.productId || item.postId || item._id || '').toString();
};

const CheckoutBoutique = () => {
  const dispatch = useDispatch();
  const history = useHistory();
  const location = useLocation();
  const { auth, cart } = useSelector((state) => state);

  const [buyerInfo, setBuyerInfo] = useState({
    fullName: auth?.user?.fullname || auth?.user?.username || '',
    phone: auth?.user?.mobile || auth?.user?.phone || '',
    wilaya: auth?.user?.wilaya || '',
    commune: auth?.user?.commune || '',
    address: ''
  });

  const [ordersState, setOrdersState] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [createdOrders, setCreatedOrders] = useState(null);

  useEffect(() => {
    if (auth?.token) {
      dispatch(getCart());
    }
  }, [auth?.token, dispatch]);

  useEffect(() => {
    if (auth?.user) {
      setBuyerInfo((prev) => ({
        ...prev,
        fullName: prev.fullName || auth.user.fullname || auth.user.username || '',
        phone: prev.phone || auth.user.mobile || auth.user.phone || '',
        wilaya: prev.wilaya || auth.user.wilaya || '',
        commune: prev.commune || auth.user.commune || ''
      }));
    }
  }, [auth?.user]);

  // Construir las órdenes por boutique desde location.state o desde cart en Redux
  const initialOrders = useMemo(() => {
    if (Array.isArray(location.state?.ordersPayload) && location.state.ordersPayload.length > 0) {
      return location.state.ordersPayload;
    }

    const groups =
      Array.isArray(cart?.boutiqueGroups) && cart.boutiqueGroups.length > 0
        ? cart.boutiqueGroups
        : Array.isArray(cart?.items) && cart.items.length > 0
          ? Object.values(
              cart.items.reduce((acc, item) => {
                const bId = getBoutiqueId(item.boutique || item.product?.boutique) || 'boutique';
                if (!acc[bId]) {
                  acc[bId] = {
                    boutique:
                      typeof item.boutique === 'object'
                        ? item.boutique
                        : { _id: bId, nom_boutique: 'Boutique' },
                    items: [],
                    subtotal: 0
                  };
                }
                const unitPrice = Number(item.unitPrice ?? item.product?.price ?? 0);
                acc[bId].items.push(item);
                acc[bId].subtotal += unitPrice * Number(item.quantity || 1);
                return acc;
              }, {})
            )
          : [];

    return groups.map((group) => {
      const bId = getBoutiqueId(group.boutique);
      const codEnabled = group.boutique?.paymentMethods?.cod !== false;
      const ccpEnabled = Boolean(group.boutique?.paymentMethods?.ccp?.enabled);
      const defaultMethod = codEnabled ? 'cod' : ccpEnabled ? 'ccp' : 'cod';
      const zones = group.boutique?.deliveryZones || [];
      const firstZone = zones[0] || null;
      const deliveryFee = Number(firstZone?.fee || 0);
      const subtotal = Number(group.subtotal || 0);

      return {
        boutiqueId: bId,
        boutiqueName: group.boutique?.nom_boutique || 'Boutique',
        paymentMethod: defaultMethod,
        ccpInfo: ccpEnabled ? group.boutique.paymentMethods.ccp : null,
        deliveryZones: zones,
        deliveryCommune: firstZone?.commune || '',
        deliveryFee,
        itemsSubtotal: subtotal,
        orderTotal: subtotal + deliveryFee,
        items: (group.items || []).map((it) => ({
          productId: getProductId(it),
          title: it.product?.title || it.title || 'Produit',
          quantity: Number(it.quantity || 1),
          unitPrice: Number(it.unitPrice ?? it.product?.price ?? 0),
          unite: it.product?.unite || 'unité',
          selectedVariant: it.selectedVariant || null
        }))
      };
    });
  }, [location.state, cart?.boutiqueGroups, cart?.items]);

  useEffect(() => {
    if (initialOrders.length > 0 && ordersState.length === 0) {
      setOrdersState(initialOrders);
    }
  }, [initialOrders, ordersState.length]);

  const handleBuyerChange = (e) => {
    const { name, value } = e.target;
    setBuyerInfo((prev) => ({ ...prev, [name]: value }));
  };

  const handleChangeBoutiquePayment = (boutiqueId, method) => {
    setOrdersState((prev) =>
      prev.map((ord) => (ord.boutiqueId === boutiqueId ? { ...ord, paymentMethod: method } : ord))
    );
  };

  const handleChangeBoutiqueZone = (boutiqueId, communeName) => {
    setOrdersState((prev) =>
      prev.map((ord) => {
        if (ord.boutiqueId !== boutiqueId) return ord;
        const zoneObj = (ord.deliveryZones || []).find((z) => z.commune === communeName);
        const fee = Number(zoneObj?.fee || 0);
        return {
          ...ord,
          deliveryCommune: communeName,
          deliveryFee: fee,
          orderTotal: Number(ord.itemsSubtotal || 0) + fee
        };
      })
    );
  };

  const grandTotal = ordersState.reduce((sum, ord) => sum + Number(ord.orderTotal || 0), 0);

  const handleSubmitOrders = async (e) => {
    e.preventDefault();
    if (!auth?.token) {
      dispatch({ type: GLOBALTYPES.ALERT, payload: { error: 'Veuillez vous connecter.' } });
      return;
    }

    if (!buyerInfo.fullName.trim() || !buyerInfo.phone.trim() || !buyerInfo.address.trim()) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'Veuillez renseigner votre nom, téléphone et adresse de livraison.' }
      });
      return;
    }

    if (ordersState.length === 0) {
      dispatch({ type: GLOBALTYPES.ALERT, payload: { error: 'Aucune commande à valider.' } });
      return;
    }

    setSubmitting(true);
    try {
      const res = await postDataAPI(
        'boutique-orders',
        {
          buyer: buyerInfo,
          orders: ordersState
        },
        auth.token
      );

      setCreatedOrders(res.data?.orders || ordersState);
      dispatch(getCart());
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: '✅ Commande enregistrée avec succès auprès des boutiques !' }
      });
    } catch (err) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: {
          error:
            err.response?.data?.msg ||
            err.response?.data?.message ||
            err.message ||
            'Erreur lors de la validation de la commande.'
        }
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (!auth?.token) {
    return (
      <div className="container py-5 text-center">
        <h3 className="mb-3">Connexion requise</h3>
        <Link to="/login" className="btn btn-primary">
          Se connecter
        </Link>
      </div>
    );
  }

  if (createdOrders) {
    return (
      <div className="container py-5">
        <div className="card border-0 shadow-sm mx-auto" style={{ maxWidth: '720px' }}>
          <div className="card-body p-4 text-center">
            <FaCheckCircle size={56} className="text-success mb-3" />
            <h3 className="fw-bold mb-2">Commande confirmée</h3>
            <p className="text-muted mb-4">
              Vos commandes ont été transmises aux boutiques sélectionnées. Le règlement se fera directement selon le mode choisi.
            </p>

            <div className="text-start mb-4">
              {createdOrders.map((ord, idx) => (
                <div key={ord._id || ord.boutiqueId || idx} className="border rounded p-3 mb-3 bg-light">
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <strong>
                      <FaStore className="me-2 text-primary" />
                      {ord.boutiqueName || ord.boutique?.nom_boutique || 'Boutique'}
                    </strong>
                    <span className="badge bg-success">
                      {Number(ord.orderTotal || 0).toLocaleString()} DA
                    </span>
                  </div>
                  <div className="small text-muted">
                    Mode de paiement:{' '}
                    <strong>
                      {ord.paymentMethod === 'ccp' ? 'CCP / BaridiMob' : 'Paiement à la livraison (COD)'}
                    </strong>
                  </div>
                  {ord.paymentMethod === 'ccp' && ord.ccpInfo && (
                    <div className="small mt-2 p-2 bg-white border rounded">
                      <div>
                        <strong>RIP / CCP :</strong> {ord.ccpInfo.rip || ord.ccpInfo.ccp || '—'}
                      </div>
                      {ord.ccpInfo.holderName && (
                        <div>
                          <strong>Titulaire :</strong> {ord.ccpInfo.holderName}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <Link to="/" className="btn btn-primary">
                Retour à l’accueil
              </Link>
              <Link to="/boutiques" className="btn btn-outline-secondary">
                Continuer mes achats
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (ordersState.length === 0) {
    return (
      <div className="container py-5 text-center">
        <h4 className="mb-3">Aucun article prêt pour le paiement</h4>
        <Link to="/cart" className="btn btn-outline-primary me-2">
          Retour au panier
        </Link>
        <Link to="/" className="btn btn-primary">
          Découvrir les boutiques
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-2">
        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-outline-secondary btn-sm d-flex align-items-center gap-1"
            onClick={() => history.push('/cart')}
          >
            <FaArrowLeft size={12} />
            <span>Panier</span>
          </button>
          <h2 className="mb-0 fw-bold">Finaliser la commande</h2>
        </div>
        <span className="badge bg-primary rounded-pill fs-6">
          {ordersState.length} boutique(s)
        </span>
      </div>

      <form onSubmit={handleSubmitOrders}>
        <div className="row g-4">
          {/* COLUMNA IZQUIERDA: DATOS DEL COMPRADOR Y DETALLE POR BOUTIQUE */}
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-header bg-light py-3">
                <h5 className="mb-0 fw-semibold">
                  <FaUser className="me-2 text-primary" />
                  Coordonnées de livraison
                </h5>
              </div>
              <div className="card-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Nom complet *</label>
                    <input
                      type="text"
                      name="fullName"
                      className="form-control"
                      placeholder="Ex: Djamel Baouali"
                      value={buyerInfo.fullName}
                      onChange={handleBuyerChange}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">
                      <FaPhoneAlt className="me-1 text-success" />
                      Téléphone *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      className="form-control"
                      placeholder="Ex: 0550 00 00 00"
                      value={buyerInfo.phone}
                      onChange={handleBuyerChange}
                      required
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">
                      <FaMapMarkerAlt className="me-1 text-danger" />
                      Wilaya
                    </label>
                    <input
                      type="text"
                      name="wilaya"
                      className="form-control"
                      placeholder="Ex: Alger"
                      value={buyerInfo.wilaya}
                      onChange={handleBuyerChange}
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-semibold">Commune</label>
                    <input
                      type="text"
                      name="commune"
                      className="form-control"
                      placeholder="Ex: Réghaïa"
                      value={buyerInfo.commune}
                      onChange={handleBuyerChange}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-semibold">Adresse complète *</label>
                    <input
                      type="text"
                      name="address"
                      className="form-control"
                      placeholder="Quartier, rue, repère..."
                      value={buyerInfo.address}
                      onChange={handleBuyerChange}
                      required
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* DETALLE POR CADA BOUTIQUE */}
            {ordersState.map((ord) => (
              <div key={ord.boutiqueId} className="card border-0 shadow-sm mb-4">
                <div className="card-header bg-light d-flex justify-content-between align-items-center py-3">
                  <strong>
                    <FaStore className="me-2 text-primary" />
                    {ord.boutiqueName}
                  </strong>
                  <span className="fw-bold text-primary">
                    {Number(ord.orderTotal || 0).toLocaleString()} DA
                  </span>
                </div>

                <div className="card-body">
                  <ul className="list-group list-group-flush mb-3">
                    {(ord.items || []).map((it, i) => (
                      <li
                        key={`${ord.boutiqueId}-${it.productId || i}`}
                        className="list-group-item px-0 d-flex justify-content-between align-items-center"
                      >
                        <div>
                          <div className="fw-semibold">{it.title || 'Produit'}</div>
                          <small className="text-muted">
                            {Number(it.quantity || 1)} × {Number(it.unitPrice || 0).toLocaleString()} DA
                          </small>
                        </div>
                        <strong>
                          {(Number(it.quantity || 1) * Number(it.unitPrice || 0)).toLocaleString()} DA
                        </strong>
                      </li>
                    ))}
                  </ul>

                  <div className="row g-3 align-items-end">
                    {Array.isArray(ord.deliveryZones) && ord.deliveryZones.length > 0 && (
                      <div className="col-md-6">
                        <label className="form-label small fw-semibold">Zone de livraison</label>
                        <select
                          className="form-select form-select-sm"
                          value={ord.deliveryCommune || ''}
                          onChange={(e) => handleChangeBoutiqueZone(ord.boutiqueId, e.target.value)}
                        >
                          {ord.deliveryZones.map((z) => (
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

                    <div className="col-md-6">
                      <label className="form-label small fw-semibold">Mode de règlement</label>
                      <div className="d-flex gap-2 flex-wrap">
                        <button
                          type="button"
                          className={`btn btn-sm d-flex align-items-center gap-1 ${
                            ord.paymentMethod === 'cod' ? 'btn-success' : 'btn-outline-success'
                          }`}
                          onClick={() => handleChangeBoutiquePayment(ord.boutiqueId, 'cod')}
                        >
                          <FaMoneyBillWave size={13} />
                          <span>À la livraison (COD)</span>
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm d-flex align-items-center gap-1 ${
                            ord.paymentMethod === 'ccp' ? 'btn-primary' : 'btn-outline-primary'
                          }`}
                          onClick={() => handleChangeBoutiquePayment(ord.boutiqueId, 'ccp')}
                        >
                          <FaUniversity size={13} />
                          <span>CCP / BaridiMob</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {ord.paymentMethod === 'ccp' && ord.ccpInfo && (
                    <div className="alert alert-info mt-3 mb-0 small">
                      <strong>Informations CCP / BaridiMob de la boutique :</strong>
                      <div>RIP / CCP : {ord.ccpInfo.rip || ord.ccpInfo.ccp || 'À confirmer avec le vendeur'}</div>
                      {ord.ccpInfo.holderName && <div>Titulaire : {ord.ccpInfo.holderName}</div>}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* COLUMNA DERECHA: RESUMEN FINAL Y CONFIRMACIÓN */}
          <div className="col-lg-4">
            <div className="card border-0 shadow-sm sticky-top" style={{ top: '80px' }}>
              <div className="card-body">
                <h5 className="card-title fw-bold mb-3">Récapitulatif</h5>
                <hr />

                {ordersState.map((ord) => (
                  <div key={ord.boutiqueId} className="d-flex justify-content-between small mb-2">
                    <span className="text-muted">{ord.boutiqueName}</span>
                    <strong>{Number(ord.orderTotal || 0).toLocaleString()} DA</strong>
                  </div>
                ))}

                <hr />

                <div className="d-flex justify-content-between align-items-center mb-3 fs-5 fw-bold">
                  <span>Total général</span>
                  <span className="text-success">{grandTotal.toLocaleString()} DA</span>
                </div>

                <button
                  type="submit"
                  className="btn btn-success w-100 py-2 fw-semibold"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" role="status" />
                      Validation en cours...
                    </>
                  ) : (
                    'Valider ma commande'
                  )}
                </button>

                <p className="text-muted small mt-3 mb-0">
                  Aucun paiement en ligne par carte plateforme n’est débité ici : vous réglez directement selon l’option choisie avec chaque boutique.
                </p>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CheckoutBoutique;