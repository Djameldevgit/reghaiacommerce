// components/adminitration/adminApove/BoutiquesTable.js
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import {
  FaCheck,
  FaTrash,
  FaEye,
  FaStore,
  FaMoneyBillWave,
  FaClock,
  FaUser,
  FaEnvelope,
  FaCrown,
  FaExclamationTriangle,
} from 'react-icons/fa';
import {
  getBoutiquesPendientes,
  aprobarBoutique,
  rechazarBoutique,
  activatePaidBoutique,
} from '../../../redux/actions/boutiqueAproveAction';

// Logo por defecto si la boutique no tiene imagen
const DEFAULT_LOGO =
  'https://res.cloudinary.com/dfjipgj2o/image/upload/q_auto/f_auto/v1775747960/boutique_to7oea.jpg';

const BoutiquesTable = ({ onLoadingChange, onPaginationUpdate }) => {
  const dispatch = useDispatch();
  const history = useHistory();
  const { auth, socket } = useSelector((state) => state);

  const boutiques = useSelector((s) => s.boutiqueAprove?.boutiques || []);
  const loading = useSelector((s) => s.boutiqueAprove?.loading || false);
  const total = useSelector((s) => s.boutiqueAprove?.total || 0);
  const page = useSelector((s) => s.boutiqueAprove?.page || 1);
  const totalPages = useSelector((s) => s.boutiqueAprove?.totalPages || 1);

  const [selectedItems, setSelectedItems] = useState([]);
  const [selectAll, setSelectAll] = useState(false);
  const [toast, setToast] = useState({ show: false, text: '', type: '' });
  const [currentPage, setCurrentPage] = useState(1);
  const [confirmModal, setConfirmModal] = useState({
    show: false,
    action: null,
    boutique: null,
    title: '',
    message: '',
    buttonClass: 'btn-primary',
    buttonText: 'Confirmer',
  });
  const [actionLoading, setActionLoading] = useState(false);
  const limit = 10;

  const hasLoadedRef = useRef(false);
  const onLoadingChangeRef = useRef(onLoadingChange);
  const onPaginationUpdateRef = useRef(onPaginationUpdate);

  useEffect(() => {
    onLoadingChangeRef.current = onLoadingChange;
    onPaginationUpdateRef.current = onPaginationUpdate;
  }, [onLoadingChange, onPaginationUpdate]);

  useEffect(() => {
    if (onLoadingChangeRef.current) onLoadingChangeRef.current(loading);
  }, [loading]);

  useEffect(() => {
    if (onPaginationUpdateRef.current && total > 0) {
      onPaginationUpdateRef.current({ total, page, totalPages });
    }
  }, [total, page, totalPages]);

  const loadBoutiques = useCallback(
    (pageNum) => {
      if (auth?.token) {
        dispatch(getBoutiquesPendientes(auth.token, pageNum, limit));
      }
    },
    [dispatch, auth?.token, limit]
  );

  useEffect(() => {
    if (!hasLoadedRef.current || currentPage !== page) {
      loadBoutiques(currentPage);
      hasLoadedRef.current = true;
    }
  }, [currentPage, loadBoutiques, page]);

  useEffect(() => {
    setSelectedItems([]);
    setSelectAll(false);
  }, [boutiques.length]);

  const handleSelectItem = (id) => {
    setSelectedItems((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedItems([]);
    } else {
      setSelectedItems(boutiques.map((b) => b._id));
    }
    setSelectAll(!selectAll);
  };

  const showToast = (text, type) => {
    setToast({ show: true, text, type });
    setTimeout(() => setToast({ show: false, text: '', type: '' }), 4000);
  };

  // ============================================================
  // MODAL DE CONFIRMACIÓN
  // ============================================================
  const openConfirmModal = (action, boutique) => {
    const configs = {
      approve: {
        title: 'Approuver la boutique',
        message: `Voulez-vous approuver la boutique "${boutique.nom_boutique}" ?`,
        buttonClass: 'btn-success',
        buttonText: 'Approuver',
      },
      activate: {
        title: 'Activer la boutique',
        message: `Confirmer le paiement et activer la boutique "${boutique.nom_boutique}" ?`,
        buttonClass: 'btn-info',
        buttonText: 'Activer',
      },
      reject: {
        title: 'Supprimer la boutique',
        message: `Voulez-vous supprimer définitivement la boutique "${boutique.nom_boutique}" ? Cette action est irréversible.`,
        buttonClass: 'btn-danger',
        buttonText: 'Supprimer',
      },
    };

    setConfirmModal({
      show: true,
      action,
      boutique,
      ...configs[action],
    });
  };

  const closeConfirmModal = () => {
    if (actionLoading) return;
    setConfirmModal({
      show: false,
      action: null,
      boutique: null,
      title: '',
      message: '',
      buttonClass: 'btn-primary',
      buttonText: 'Confirmer',
    });
  };

  // ============================================================
  // EJECUTAR ACCIÓN
  // ============================================================
  const executeAction = async () => {
    const { action, boutique } = confirmModal;
    if (!action || !boutique) return;

    setActionLoading(true);
    try {
      let result;

      if (action === 'approve') {
        result = await dispatch(
          aprobarBoutique(boutique._id, auth.token, auth, socket, boutique)
        );
        if (result?.success) showToast('✅ Boutique approuvée avec succès', 'success');
        else showToast(result?.error || "Erreur lors de l'approbation", 'danger');
      } else if (action === 'activate') {
        result = await dispatch(
          activatePaidBoutique(boutique._id, auth.token, auth, socket, boutique)
        );
        if (result?.success) showToast('✅ Paiement confirmé. Boutique activée', 'success');
        else showToast(result?.error || "Erreur lors de l'activation", 'danger');
      } else if (action === 'reject') {
        result = await dispatch(
          rechazarBoutique(boutique._id, auth.token, auth, socket, boutique)
        );
        if (result?.success) showToast('🗑️ Boutique supprimée', 'warning');
        else showToast(result?.error || 'Erreur lors de la suppression', 'danger');
      }

      closeConfirmModal();
    } finally {
      setActionLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages && newPage !== currentPage) {
      setCurrentPage(newPage);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const handleViewBoutique = (boutiqueId) => {
    history.push(`/boutique/${boutiqueId}`);
  };

  // ============================================================
  // BADGE DE ESTADO
  // ============================================================
  const renderStatusBadge = (b) => {
    if (b.pendiente) {
      return (
        <span className="badge bg-warning text-dark">
          <FaClock className="me-1" size={10} /> En attente
        </span>
      );
    }
    if (b.isActive) {
      return (
        <span className="badge bg-success">
          <FaCheck className="me-1" size={10} /> Active
        </span>
      );
    }
    return (
      <span className="badge bg-secondary">
        <FaMoneyBillWave className="me-1" size={10} /> Attente paiement
      </span>
    );
  };

  // ============================================================
  // BADGE DE PLAN
  // ============================================================
  const renderPlanBadge = (plan) => {
    const config = {
      gratuit: { bg: 'secondary', icon: <FaStore size={10} /> },
      basique: { bg: 'primary', icon: <FaStore size={10} /> },
      premium: { bg: 'warning', icon: <FaCrown size={10} /> },
      entreprise: { bg: 'dark', icon: <FaCrown size={10} /> },
    };
    const c = config[plan] || config.gratuit;
    return (
      <span className={`badge bg-${c.bg}`}>
        {c.icon} <span className="text-capitalize ms-1">{plan}</span>
      </span>
    );
  };

  // ============================================================
  // LOADING INICIAL
  // ============================================================
  if (loading && boutiques.length === 0) {
    return (
      <div className="card border-0 shadow-sm">
        <div className="card-body text-center py-5">
          <span className="spinner-border text-primary" role="status" aria-hidden="true" />
          <p className="mt-3 text-muted mb-0">Chargement des boutiques en attente...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ============================================================ */}
      {/* TOAST */}
      {/* ============================================================ */}
      {toast.show && (
        <div
          className={`alert alert-${toast.type} alert-dismissible fade show`}
          role="alert"
        >
          {toast.text}
          <button
            type="button"
            className="btn-close"
            onClick={() => setToast({ ...toast, show: false })}
            aria-label="Close"
          />
        </div>
      )}

      {/* ============================================================ */}
      {/* CARD PRINCIPAL */}
      {/* ============================================================ */}
      <div className="card border-0 shadow-sm">
        {/* HEADER */}
        <div className="card-header bg-white border-0 py-3">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <div>
              <h5 className="mb-0 fw-bold d-flex align-items-center">
                <FaStore className="me-2" style={{ color: '#EC4899' }} />
                Boutiques en attente
                {total > 0 && (
                  <span className="badge bg-warning text-dark ms-2">{total}</span>
                )}
              </h5>
              <small className="text-muted">
                Page {page} sur {totalPages}
              </small>
            </div>
            {boutiques.length > 0 && (
              <div className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input"
                  id="selectAllBoutiques"
                  checked={selectAll}
                  onChange={handleSelectAll}
                />
                <label className="form-check-label small" htmlFor="selectAllBoutiques">
                  Tout sélectionner
                </label>
              </div>
            )}
          </div>
        </div>

        {/* BARRA DE SELECCIÓN */}
        {selectedItems.length > 0 && (
          <div className="card-body bg-light py-2 border-bottom">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold small">
                <FaCheck className="me-2 text-success" />
                {selectedItems.length} boutique(s) sélectionnée(s)
              </span>
              <div className="d-flex gap-2">
                <button
                  type="button"
                  className="btn btn-success btn-sm"
                  onClick={() => {
                    selectedItems.forEach((id) => {
                      const b = boutiques.find((x) => x._id === id);
                      if (b) openConfirmModal('approve', b);
                    });
                  }}
                >
                  <FaCheck className="me-1" /> Approuver
                </button>
                <button
                  type="button"
                  className="btn btn-info btn-sm"
                  onClick={() => {
                    selectedItems.forEach((id) => {
                      const b = boutiques.find((x) => x._id === id);
                      if (b) openConfirmModal('activate', b);
                    });
                  }}
                >
                  <FaMoneyBillWave className="me-1" /> Activer paiement
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TABLA o EMPTY STATE */}
        {boutiques.length === 0 ? (
          <div className="card-body text-center py-5">
            <FaStore className="text-muted mb-3" size={64} style={{ opacity: 0.3 }} />
            <h5 className="text-muted">Aucune boutique en attente</h5>
            <p className="small text-muted mb-0">
              Toutes les boutiques ont été vérifiées
            </p>
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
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
                    <th style={{ width: '80px' }}>Logo</th>
                    <th>Boutique</th>
                    <th>Propriétaire</th>
                    <th style={{ width: '100px' }}>Plan</th>
                    <th style={{ width: '140px' }}>Statut</th>
                    <th style={{ width: '100px' }}>Date</th>
                    <th style={{ width: '180px' }} className="text-center">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {boutiques.map((boutique) => (
                    <tr
                      key={boutique._id}
                      className={selectedItems.includes(boutique._id) ? 'table-primary' : ''}
                    >
                      <td>
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={selectedItems.includes(boutique._id)}
                          onChange={() => handleSelectItem(boutique._id)}
                        />
                      </td>

                      {/* ✅ IMAGEN CLICABLE MEJORADA */}
                      <td>
                        <div
                          onClick={() => handleViewBoutique(boutique._id)}
                          className="position-relative d-inline-block boutique-thumb"
                          style={{ cursor: 'pointer' }}
                          title="Cliquer pour voir le détail"
                        >
                          <img
                            src={boutique.images?.[0]?.url || DEFAULT_LOGO}
                            alt={boutique.nom_boutique}
                            className="rounded shadow-sm"
                            style={{
                              width: '64px',
                              height: '64px',
                              objectFit: 'cover',
                              transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.transform = 'scale(1.08)';
                              e.currentTarget.style.boxShadow = '0 4px 12px rgba(236,72,153,0.4)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.transform = 'scale(1)';
                              e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.1)';
                            }}
                            onError={(e) => {
                              e.currentTarget.src = DEFAULT_LOGO;
                            }}
                          />
                          {/* Icono de "ver" superpuesto al hover */}
                          <div
                            className="position-absolute top-50 start-50 translate-middle text-white opacity-0 boutique-thumb-overlay"
                            style={{
                              background: 'rgba(0,0,0,0.5)',
                              borderRadius: '0.375rem',
                              width: '64px',
                              height: '64px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              transition: 'opacity 0.2s ease',
                              pointerEvents: 'none',
                            }}
                          >
                            <FaEye size={20} />
                          </div>
                        </div>
                      </td>

                      {/* NOMBRE + DOMINIO */}
                      <td>
                        <div className="fw-semibold text-truncate" style={{ maxWidth: '220px' }}>
                          {boutique.nom_boutique}
                        </div>
                        <small className="text-muted">
                          <code className="bg-light px-1 rounded">
                            {boutique.domaine_boutique}
                          </code>
                        </small>
                      </td>

                      {/* PROPIETARIO */}
                      <td>
                        <div className="d-flex flex-column small">
                          <span className="fw-medium">
                            <FaUser className="me-1 text-muted" size={10} />
                            {boutique.user?.username || 'N/A'}
                          </span>
                          {boutique.user?.email && (
                            <small className="text-muted text-truncate" style={{ maxWidth: '180px' }}>
                              <FaEnvelope className="me-1" size={9} />
                              {boutique.user.email}
                            </small>
                          )}
                        </div>
                      </td>

                      {/* PLAN */}
                      <td>{renderPlanBadge(boutique.plan)}</td>

                      {/* ESTADO */}
                      <td>{renderStatusBadge(boutique)}</td>

                      {/* FECHA */}
                      <td>
                        <small className="text-muted">{formatDate(boutique.createdAt)}</small>
                      </td>

                      {/* ACCIONES */}
                      <td>
                        <div className="d-flex gap-1 justify-content-center">
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            onClick={() => handleViewBoutique(boutique._id)}
                            title="Voir détails"
                          >
                            <FaEye />
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-success btn-sm"
                            onClick={() => openConfirmModal('approve', boutique)}
                            title="Approuver"
                            disabled={!boutique.pendiente}
                          >
                            <FaCheck />
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-info btn-sm"
                            onClick={() => openConfirmModal('activate', boutique)}
                            title="Activer le paiement"
                            disabled={boutique.pendiente || boutique.isActive}
                          >
                            <FaMoneyBillWave />
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => openConfirmModal('reject', boutique)}
                            title="Supprimer"
                          >
                            <FaTrash />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* PAGINACIÓN */}
            {totalPages > 1 && (
              <div className="card-footer bg-white border-0 py-3">
                <nav aria-label="Pagination boutiques">
                  <ul className="pagination justify-content-center mb-0">
                    <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                      <button
                        type="button"
                        className="page-link"
                        onClick={() => handlePageChange(page - 1)}
                        disabled={page === 1}
                      >
                        Précédent
                      </button>
                    </li>
                    {[...Array(Math.min(totalPages, 5))].map((_, idx) => (
                      <li
                        key={idx + 1}
                        className={`page-item ${page === idx + 1 ? 'active' : ''}`}
                      >
                        <button
                          type="button"
                          className="page-link"
                          onClick={() => handlePageChange(idx + 1)}
                        >
                          {idx + 1}
                        </button>
                      </li>
                    ))}
                    <li
                      className={`page-item ${page === totalPages ? 'disabled' : ''}`}
                    >
                      <button
                        type="button"
                        className="page-link"
                        onClick={() => handlePageChange(page + 1)}
                        disabled={page === totalPages}
                      >
                        Suivant
                      </button>
                    </li>
                  </ul>
                </nav>
              </div>
            )}
          </>
        )}
      </div>

      {/* ============================================================ */}
      {/* MODAL DE CONFIRMACIÓN NATIVO */}
      {/* ============================================================ */}
      {confirmModal.show && (
        <>
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
            onClick={closeConfirmModal}
          >
            <div
              className="modal-dialog modal-dialog-centered"
              role="document"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="modal-content">
                <div className="modal-header">
                  <h5 className="modal-title d-flex align-items-center">
                    {confirmModal.action === 'reject' && (
                      <FaExclamationTriangle className="me-2 text-danger" />
                    )}
                    {confirmModal.action === 'approve' && (
                      <FaCheck className="me-2 text-success" />
                    )}
                    {confirmModal.action === 'activate' && (
                      <FaMoneyBillWave className="me-2 text-info" />
                    )}
                    {confirmModal.title}
                  </h5>
                  <button
                    type="button"
                    className="btn-close"
                    onClick={closeConfirmModal}
                    disabled={actionLoading}
                    aria-label="Close"
                  />
                </div>
                <div className="modal-body">
                  <p className="mb-0">{confirmModal.message}</p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={closeConfirmModal}
                    disabled={actionLoading}
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    className={`btn ${confirmModal.buttonClass}`}
                    onClick={executeAction}
                    disabled={actionLoading}
                  >
                    {actionLoading ? (
                      <>
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        />
                        Traitement...
                      </>
                    ) : (
                      confirmModal.buttonText
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Estilos inline mínimos para el efecto hover de la miniatura */}
      <style>{`
        .boutique-thumb:hover .boutique-thumb-overlay {
          opacity: 1 !important;
        }
      `}</style>
    </>
  );
};

export default BoutiquesTable;