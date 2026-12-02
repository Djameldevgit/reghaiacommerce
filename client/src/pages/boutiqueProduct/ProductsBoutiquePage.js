// 📂 pages/ProductsBoutiquePage.jsx - VERSIÓN BOOTSTRAP 5 NATIVO
import React, { useEffect, useState, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router-dom';
import {
  FaBox,
  FaPlus,
  FaArrowLeft,
  FaStore,
  FaClock,
  FaCheckCircle,
  FaExclamationTriangle,
  FaHome,
} from 'react-icons/fa';

import {
  deleteBoutiqueProduct,
  getBoutiqueProducts,
} from '../../redux/actions/boutiqueProductAction';
import { getBoutique } from '../../redux/actions/boutiqueAction';
import ProductManagementCard from '../../components/boutique/ProductCard';

const ProductsBoutiquePage = () => {
  const { boutiqueId } = useParams();
  const dispatch = useDispatch();

  const auth = useSelector((state) => state.auth);
  const currentBoutique = useSelector((state) => state.boutique?.currentBoutique);
  const loadingBoutique = useSelector((state) => state.boutique?.loading);
  const productsState = useSelector((state) => state.boutiqueProduct?.products || {});
  const loadingProductsGlobal = useSelector(
    (state) => state.boutiqueProduct?.loadingProducts || false
  );

  // ✅ Memo: evita objeto nuevo en cada render
  const boutiqueProducts = useMemo(
    () =>
      productsState[boutiqueId] || {
        products: [],
        total: 0,
        loading: false,
      },
    [productsState, boutiqueId]
  );

  const [refresh, setRefresh] = useState(false);
  const [error, setError] = useState(null);

  const isLoading =
    (loadingProductsGlobal && boutiqueProducts.products.length === 0) || loadingBoutique;

  // ============================================================
  // CARGA
  // ============================================================
  useEffect(() => {
    if (!boutiqueId || !auth?.token) return;

    const load = async () => {
      try {
        setError(null);
        await Promise.all([
          dispatch(getBoutique(boutiqueId, auth)),
          dispatch(getBoutiqueProducts(boutiqueId, { page: 1, limit: 50 }, auth)),
        ]);
      } catch (err) {
        console.error('❌ Error cargando productos:', err);
        setError(
          err.response?.data?.message ||
            err.message ||
            'Impossible de charger les produits'
        );
      }
    };

    load();
  }, [dispatch, boutiqueId, auth, refresh]);

  // ============================================================
  // DELETE
  // ============================================================
  const handleDelete = async (productId) => {
    try {
      await dispatch(deleteBoutiqueProduct({ boutiqueId, productId, auth }));
      setRefresh((prev) => !prev);
    } catch (err) {
      setError(err.message || 'Erreur lors de la suppression');
    }
  };

  // ============================================================
  // STATS
  // ============================================================
  const stats = useMemo(() => {
    const products = boutiqueProducts.products || [];
    return {
      total: products.length,
      pending: products.filter((p) => p.pendiente === true).length,
      active: products.filter((p) => p.isActive !== false && p.pendiente !== true).length,
    };
  }, [boutiqueProducts.products]);

  const themeColor = currentBoutique?.couleur_theme || '#6366F1';
  const boutiqueName = currentBoutique?.nom_boutique || 'ma boutique';
  const newProductUrl = `/boutique/${boutiqueId}/products/new`;

  // ============================================================
  // LOADING
  // ============================================================
  if (isLoading) {
    return (
      <div className="container py-5 text-center">
        <span
          className="spinner-border"
          role="status"
          style={{ color: themeColor, width: '3rem', height: '3rem' }}
        >
          <span className="visually-hidden">Chargement...</span>
        </span>
        <p className="text-muted mt-3">Chargement des produits...</p>
      </div>
    );
  }

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="bg-light min-vh-100 py-4">
      <div className="container" style={{ maxWidth: '1400px' }}>
        {/* ============================================================ */}
        {/* BREADCRUMB */}
        {/* ============================================================ */}
        <nav aria-label="breadcrumb" className="mb-3">
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item">
              <Link to="/" className="text-decoration-none">
                <FaHome className="me-1" size={12} />
                Accueil
              </Link>
            </li>
            <li className="breadcrumb-item">
              <Link to="/mes-boutiques" className="text-decoration-none">
                Mes boutiques
              </Link>
            </li>
            <li className="breadcrumb-item active" aria-current="page">
              Produits
            </li>
          </ol>
        </nav>

        {/* ============================================================ */}
        {/* HEADER */}
        {/* ============================================================ */}
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-3 p-md-4">
            <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
              <div className="d-flex align-items-start gap-3">
                <Link
                  to="/mes-boutiques"
                  className="btn btn-light btn-sm d-flex align-items-center"
                  title="Retour à mes boutiques"
                >
                  <FaArrowLeft className="me-md-2" />
                  <span className="d-none d-md-inline">Retour</span>
                </Link>

                <div>
                  <h1 className="h4 mb-1 fw-bold d-flex align-items-center flex-wrap gap-2">
                    <FaBox style={{ color: themeColor }} />
                    <span>Produits de {boutiqueName}</span>
                  </h1>
                  {currentBoutique?.domaine_boutique && (
                    <small className="text-muted d-flex align-items-center gap-1">
                      <FaStore size={11} />
                      {currentBoutique.domaine_boutique}
                    </small>
                  )}
                </div>
              </div>

              <Link
                to={newProductUrl}
                className="btn btn-lg d-inline-flex align-items-center gap-2 align-self-start align-self-md-center"
                style={{
                  backgroundColor: themeColor,
                  borderColor: themeColor,
                  color: '#fff',
                }}
              >
                <FaPlus />
                <span className="d-none d-sm-inline">Ajouter un produit</span>
                <span className="d-sm-none">Ajouter</span>
              </Link>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* ALERT ERROR */}
        {/* ============================================================ */}
        {error && (
          <div className="alert alert-danger alert-dismissible fade show" role="alert">
            <FaExclamationTriangle className="me-2" />
            {error}
            <button
              type="button"
              className="btn-close"
              onClick={() => setError(null)}
              aria-label="Fermer"
            />
          </div>
        )}

        {/* ============================================================ */}
        {/* STATS */}
        {/* ============================================================ */}
        <div className="row g-3 mb-4">
          {/* Total */}
          <div className="col-12 col-sm-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0"
                  style={{
                    width: '48px',
                    height: '48px',
                    backgroundColor: `${themeColor}15`,
                    color: themeColor,
                  }}
                >
                  <FaBox size={20} />
                </div>
                <div>
                  <div className="h4 mb-0 fw-bold">{stats.total}</div>
                  <small className="text-muted text-uppercase">Total produits</small>
                </div>
              </div>
            </div>
          </div>

          {/* En attente */}
          <div className="col-12 col-sm-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 bg-warning bg-opacity-10 text-warning"
                  style={{ width: '48px', height: '48px' }}
                >
                  <FaClock size={20} />
                </div>
                <div>
                  <div className="h4 mb-0 fw-bold">{stats.pending}</div>
                  <small className="text-muted text-uppercase">En attente</small>
                </div>
              </div>
            </div>
          </div>

          {/* Actifs */}
          <div className="col-12 col-sm-4">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body d-flex align-items-center gap-3">
                <div
                  className="rounded-circle d-flex align-items-center justify-content-center flex-shrink-0 bg-success bg-opacity-10 text-success"
                  style={{ width: '48px', height: '48px' }}
                >
                  <FaCheckCircle size={20} />
                </div>
                <div>
                  <div className="h4 mb-0 fw-bold">{stats.active}</div>
                  <small className="text-muted text-uppercase">Actifs</small>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* EMPTY STATE */}
        {/* ============================================================ */}
        {boutiqueProducts.products.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body text-center py-5">
              <div
                className="rounded-circle d-inline-flex align-items-center justify-content-center mb-3"
                style={{
                  width: '100px',
                  height: '100px',
                  backgroundColor: `${themeColor}10`,
                  color: themeColor,
                }}
              >
                <FaBox size={48} />
              </div>
              <h3 className="h5 fw-bold mb-2">Aucun produit pour le moment</h3>
              <p className="text-muted mb-4">
                Ajoutez votre premier produit à cette boutique pour commencer à vendre
              </p>
              <Link
                to={newProductUrl}
                className="btn btn-lg d-inline-flex align-items-center gap-2"
                style={{
                  backgroundColor: themeColor,
                  borderColor: themeColor,
                  color: '#fff',
                }}
              >
                <FaPlus />
                Ajouter mon premier produit
              </Link>
            </div>
          </div>
        ) : (
          /* ============================================================ */
          /* GRID DE PRODUCTOS */
          /* ============================================================ */
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3 g-md-4">
            {boutiqueProducts.products.map((product) => (
              <div key={product._id} className="col">
                <ProductManagementCard
                  product={product}
                  boutiqueId={boutiqueId}
                  onDelete={handleDelete}
                  themeColor={themeColor}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductsBoutiquePage;