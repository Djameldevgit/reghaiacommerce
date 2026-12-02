// 📂 components/admin/ProductsTable.js
// ✅ Bootstrap 5 puro (sin react-bootstrap)
// ✅ Acciones desde boutiqueProductAproveAction
// ✅ Estado desde productAprove reducer

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  FaCheck,
  FaTrash,
  FaEye,
  FaBox,
  FaStore,
  FaMoneyBillWave,
  FaTimes,
} from 'react-icons/fa';
import {
  getPendingProducts,
  aprobarProduct,
  rechazarProduct,
} from '../../../redux/actions/boutiqueProductAproveAction';

const ProductsTable = ({ selectedCategory, onLoadingChange, onPaginationUpdate }) => {
  const dispatch = useDispatch();

  // ✅ Estado global
  const { auth, socket } = useSelector((state) => state);
  const {
    pendingProducts = [],
    loading = false,
  } = useSelector((state) => state.productAprove || {});

  // ✅ Estado local
  const [selectedItems, setSelectedItems] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [message, setMessage] = useState({ show: false, text: '', type: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 10;

  // ✅ Refs para evitar bucles
  const hasLoadedRef = useRef(false);
  const onLoadingChangeRef = useRef(onLoadingChange);
  const onPaginationUpdateRef = useRef(onPaginationUpdate);

  useEffect(() => {
    onLoadingChangeRef.current = onLoadingChange;
    onPaginationUpdateRef.current = onPaginationUpdate;
  }, [onLoadingChange, onPaginationUpdate]);

  useEffect(() => {
    if (onLoadingChangeRef.current) {
      onLoadingChangeRef.current(loading);
    }
  }, [loading]);

  // ✅ Filtro por categoría (client-side)
  const filteredProducts = React.useMemo(() => {
    if (!selectedCategory?.slug || selectedCategory.slug === 'products') {
      return pendingProducts;
    }
    return pendingProducts.filter(
      (p) => p.categorie === selectedCategory.slug
    );
  }, [pendingProducts, selectedCategory]);

  // ✅ Paginación client-side
  const totalProducts = filteredProducts.length;
  const totalPagesProducts = Math.max(1, Math.ceil(totalProducts / limit));
  const pageProducts = currentPage;
  const products = React.useMemo(() => {
    const start = (currentPage - 1) * limit;
    return filteredProducts.slice(start, start + limit);
  }, [filteredProducts, currentPage, limit]);

  // ✅ Notificar paginación
  useEffect(() => {
    if (onPaginationUpdateRef.current && totalProducts >= 0) {
      onPaginationUpdateRef.current({
        total: totalProducts,
        page: pageProducts,
        totalPages: totalPagesProducts,
      });
    }
  }, [totalProducts, pageProducts, totalPagesProducts]);

  // ✅ Carga inicial
  const loadProducts = useCallback(() => {
    if (auth?.token) {
      dispatch(getPendingProducts(auth));
    }
  }, [dispatch, auth]);

  useEffect(() => {
    if (!hasLoadedRef.current && auth?.token) {
      loadProducts();
      hasLoadedRef.current = true;
    }
  }, [loadProducts, auth?.token]);

  // ✅ Reset selección cuando cambian los productos
  useEffect(() => {
    setSelectedItems([]);
    setSelectAll(false);
  }, [pendingProducts.length]);

  // ✅ Reset página al cambiar de categoría
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCategory]);

  const handleSelectItem = (id) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedItems([]);
    } else {
      setSelectedItems(products.map((p) => p._id));
    }
    setSelectAll(!selectAll);
  };

  const showMessage = (text, type) => {
    setMessage({ show: true, text, type });
    setTimeout(() => setMessage({ show: false, text: '', type: '' }), 3000);
  };

  // ✅ APROBAR
  const handleApprove = async (product) => {
    if (!window.confirm(`Approuver le produit "${product.title}" ?`)) return;

    try {
      await dispatch(aprobarProduct({ productId: product._id, auth, socket }));
      showMessage('Produit approuvé avec succès', 'success');
    } catch (err) {
      showMessage(err?.message || "Erreur lors de l'approbation", 'danger');
    }
  };

  // ✅ RECHAZAR
  const handleReject = async (product) => {
    const reason = window.prompt(
      `Raison du rejet de "${product.title}" (optionnel) :`,
      ''
    );
    if (reason === null) return; // cancelado

    try {
      await dispatch(
        rechazarProduct({ productId: product._id, reason, auth, socket })
      );
      showMessage('Produit rejeté', 'warning');
    } catch (err) {
      showMessage(err?.message || 'Erreur lors du rejet', 'danger');
    }
  };

  // ✅ Aprobar selección en lote
  const handleApproveSelected = async () => {
    if (
      !window.confirm(
        `Approuver ${selectedItems.length} produit(s) sélectionné(s) ?`
      )
    )
      return;

    for (const id of selectedItems) {
      const product = products.find((p) => p._id === id);
      if (product) {
        try {
          await dispatch(aprobarProduct({ productId: id, auth, socket }));
        } catch (err) {
          console.error('Error approving', id, err);
        }
      }
    }
    showMessage(`${selectedItems.length} produit(s) approuvé(s)`, 'success');
    setSelectedItems([]);
    setSelectAll(false);
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPagesProducts && newPage !== currentPage) {
      setCurrentPage(newPage);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const handleViewProduct = (productId) => {
    console.log('🖱️ Navegando a producto:', productId);
    // navigate(`/product/${productId}`);
  };

  // ✅ Generar rango de páginas (máx 5)
  const getPageNumbers = () => {
    const maxVisible = 5;
    const pages = [];
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPagesProducts, start + maxVisible - 1);
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  };

  // ✅ Loading inicial
  if (loading && pendingProducts.length === 0) {
    return (
      <div className="card border-0 shadow-sm text-center py-5">
        <div className="card-body">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Chargement...</span>
          </div>
          <p className="mt-3 mb-0">Chargement des produits en attente...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ✅ Alerta */}
      {message.show && (
        <div
          className={`alert alert-${message.type} alert-dismissible fade show`}
          role="alert"
        >
          {message.text}
          <button
            type="button"
            className="btn-close"
            aria-label="Close"
            onClick={() => setMessage({ show: false, text: '', type: '' })}
          />
        </div>
      )}

      <div className="card border-0 shadow-sm">
        {/* ✅ Header */}
        <div className="card-header bg-white border-0 py-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5 className="mb-0 fw-bold">
                <FaBox className="me-2" style={{ color: '#EC4899' }} />
                Produits en attente
                {selectedCategory?.name &&
                  selectedCategory.name !== 'products' && (
                    <span className="badge bg-info ms-2">
                      {selectedCategory.name}
                    </span>
                  )}
              </h5>
              <small className="text-muted">
                Page {pageProducts} sur {totalPagesProducts} - Total:{' '}
                {totalProducts} produit(s)
              </small>
            </div>
            {products.length > 0 && (
              <div className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input"
                  id="selectAll"
                  checked={selectAll}
                  onChange={handleSelectAll}
                />
                <label className="form-check-label small" htmlFor="selectAll">
                  Tout sélectionner
                </label>
              </div>
            )}
          </div>
        </div>

        {/* ✅ Barra de selección */}
        {selectedItems.length > 0 && (
          <div className="card-body bg-light py-2">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold">
                <FaCheck className="me-2 text-success" />
                {selectedItems.length} produit(s) sélectionné(s)
              </span>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-sm btn-success"
                  onClick={handleApproveSelected}
                >
                  <FaCheck className="me-1" /> Approuver sélection
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ✅ Tabla / vacío */}
        {products.length === 0 ? (
          <div className="card-body text-center py-5">
            <FaBox className="fs-1 text-muted mb-3 opacity-50" />
            <h5 className="text-muted">Aucun produit en attente</h5>
            <p className="small text-muted mb-0">
              Tous les produits ont été vérifiés
            </p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover mb-0 align-middle">
                <thead className="table-light">
                  <tr>
                    <th style={{ width: '40px' }}>
                      <input
                        type="checkbox"
                        className="form-check-input"
                        checked={selectAll}
                        onChange={handleSelectAll}
                      />
                    </th>
                    <th style={{ width: '80px' }}>Image</th>
                    <th>Produit</th>
                    <th>Boutique</th>
                    <th>Prix</th>
                    <th>État</th>
                    <th>Catégorie</th>
                    <th>Date</th>
                    <th style={{ width: '150px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr
                      key={product._id}
                      className={
                        selectedItems.includes(product._id) ? 'table-primary' : ''
                      }
                    >
                      <td>
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={selectedItems.includes(product._id)}
                          onChange={() => handleSelectItem(product._id)}
                        />
                      </td>
                      <td>
                        <div
                          onClick={() => handleViewProduct(product._id)}
                          style={{ cursor: 'pointer' }}
                        >
                          {product.images?.[0]?.url ? (
                            <img
                              src={product.images[0].url}
                              alt={product.title}
                              width="60"
                              height="40"
                              className="rounded"
                              style={{ objectFit: 'cover' }}
                            />
                          ) : (
                            <div
                              className="bg-dark rounded d-flex align-items-center justify-content-center"
                              style={{ width: '60px', height: '40px' }}
                            >
                              <FaBox className="text-white opacity-50" size={20} />
                            </div>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="fw-medium">
                          {product.title?.substring(0, 40)}
                        </div>
                        <small className="text-muted">{product.subCategory}</small>
                      </td>
                      <td>
                        <div className="d-flex flex-column">
                          <div className="d-flex align-items-center gap-1">
                            <FaStore className="text-muted small" />
                            <span className="small fw-medium">
                              {product.boutique?.nom_boutique || 'N/A'}
                            </span>
                          </div>
                          <small className="text-muted">
                            {product.boutique?.user?.email}
                          </small>
                        </div>
                      </td>
                      <td>
                        <div className="fw-bold text-primary">
                          <FaMoneyBillWave className="me-1" size={12} />
                          {product.price?.toLocaleString()} DA
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge rounded-pill bg-${
                            product.etat === 'neuf'
                              ? 'success'
                              : product.etat === 'comme-neuf'
                              ? 'info'
                              : product.etat === 'bon-etat'
                              ? 'warning'
                              : 'secondary'
                          }`}
                        >
                          {product.etat}
                        </span>
                      </td>
                      <td>
                        <span className="badge rounded-pill bg-info">
                          {product.categorie}
                        </span>
                      </td>
                      <td>
                        <small className="text-muted">
                          {formatDate(product.createdAt)}
                        </small>
                      </td>
                      <td>
                        <div className="d-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => handleViewProduct(product._id)}
                            title="Voir détails"
                          >
                            <FaEye />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-success"
                            onClick={() => handleApprove(product)}
                            title="Approuver"
                          >
                            <FaCheck />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleReject(product)}
                            title="Rejeter"
                          >
                            <FaTimes />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* ✅ Paginación */}
            {totalPagesProducts > 1 && (
              <div className="card-footer bg-white border-0 py-3">
                <div className="d-flex justify-content-center">
                  <nav aria-label="Pagination produits">
                    <ul className="pagination mb-0">
                      <li
                        className={`page-item ${
                          pageProducts === 1 ? 'disabled' : ''
                        }`}
                      >
                        <button
                          className="page-link"
                          onClick={() => handlePageChange(pageProducts - 1)}
                          disabled={pageProducts === 1}
                        >
                          &laquo;
                        </button>
                      </li>

                      {getPageNumbers().map((p) => (
                        <li
                          key={p}
                          className={`page-item ${
                            pageProducts === p ? 'active' : ''
                          }`}
                        >
                          <button
                            className="page-link"
                            onClick={() => handlePageChange(p)}
                          >
                            {p}
                          </button>
                        </li>
                      ))}

                      <li
                        className={`page-item ${
                          pageProducts === totalPagesProducts ? 'disabled' : ''
                        }`}
                      >
                        <button
                          className="page-link"
                          onClick={() => handlePageChange(pageProducts + 1)}
                          disabled={pageProducts === totalPagesProducts}
                        >
                          &raquo;
                        </button>
                      </li>
                    </ul>
                  </nav>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
};

export default ProductsTable;