import React, { useEffect, useState, useCallback } from 'react';
import { FaEye, FaUser, FaClock } from 'react-icons/fa';
import './boutiqueModals.css';

const ViewersModal = ({ show, onHide, boutiqueId, boutiqueName, token }) => {
  const [viewers, setViewers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadViewers = useCallback(async () => {
    if (!boutiqueId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/boutique/${boutiqueId}/viewers`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (data.success) {
        setViewers(Array.isArray(data.viewers) ? data.viewers : []);
      } else {
        setError(data.message || 'Erreur lors du chargement');
      }
    } catch (err) {
      setError('Impossible de charger la liste des vues');
      console.error('Error loading viewers:', err);
    } finally {
      setLoading(false);
    }
  }, [boutiqueId, token]);

  useEffect(() => {
    if (show && boutiqueId) {
      loadViewers();
    }
  }, [show, boutiqueId, loadViewers]);

  useEffect(() => {
    if (!show) return;
    document.body.classList.add('modal-open');
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onHide?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.classList.remove('modal-open');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [show, onHide]);

  const formatDate = (date) => {
    if (!date) return '';
    const d = new Date(date);
    const now = new Date();
    const diffHours = Math.floor((now - d) / (1000 * 60 * 60));

    if (diffHours < 1) return "À l'instant";
    if (diffHours < 24) return `Il y a ${diffHours} heure${diffHours > 1 ? 's' : ''}`;
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };

  if (!show) return null;

  return (
    <>
      <div className="modal-backdrop fade show" onClick={onHide} />
      <div
        className="modal fade show d-block"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
        onClick={onHide}
      >
        <div
          className="modal-dialog modal-dialog-centered modal-dialog-scrollable boutique-modal-dialog"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-content boutique-modal-content">
            <div className="modal-header border-0 pb-1">
              <div className="d-flex align-items-center gap-2 min-w-0">
                <div className="bg-primary bg-opacity-10 p-2 rounded-circle flex-shrink-0">
                  <FaEye className="text-primary" size={18} />
                </div>
                <div className="min-w-0">
                  <h5 className="modal-title mb-0 text-truncate">Vues de la boutique</h5>
                  <small className="text-muted d-block text-truncate">
                    {boutiqueName} • {viewers.length} vue{viewers.length > 1 ? 's' : ''}
                  </small>
                </div>
              </div>
              <button
                type="button"
                className="btn-close"
                aria-label="Fermer"
                onClick={onHide}
              />
            </div>

            <div className="modal-body boutique-modal-body">
              {loading ? (
                <div className="d-flex flex-column align-items-center justify-content-center py-5">
                  <div className="spinner-border spinner-border-sm text-primary" role="status">
                    <span className="visually-hidden">Chargement...</span>
                  </div>
                  <p className="text-muted small mt-2 mb-0">Chargement des vues...</p>
                </div>
              ) : error ? (
                <div className="d-flex flex-column align-items-center justify-content-center text-center py-4">
                  <div className="text-danger mb-2 fs-4">⚠️</div>
                  <p className="text-muted small mb-2">{error}</p>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={loadViewers}
                  >
                    Réessayer
                  </button>
                </div>
              ) : viewers.length === 0 ? (
                <div className="d-flex flex-column align-items-center justify-content-center text-center py-5">
                  <div className="boutique-empty-icon mb-2">👀</div>
                  <p className="text-muted mb-1">Aucune vue pour le moment</p>
                  <small className="text-muted">Les vues apparaîtront ici</small>
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {viewers.map((viewer, idx) => (
                    <li
                      key={viewer._id || idx}
                      className="list-group-item border-0 px-0 py-1 bg-transparent"
                    >
                      <div className="boutique-user-row">
                        {viewer.avatar ? (
                          <img
                            src={viewer.avatar}
                            alt={viewer.name || viewer.username || 'Avatar'}
                            className="boutique-avatar"
                          />
                        ) : (
                          <div className="boutique-avatar-fallback bg-light">
                            <FaUser className="text-secondary" size={18} />
                          </div>
                        )}

                        <div className="boutique-user-info">
                          <div className="fw-semibold text-truncate">
                            {viewer.name || viewer.username || 'Utilisateur'}
                          </div>
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <small className="text-muted text-truncate">
                              @{viewer.username || 'utilisateur'}
                            </small>
                            {viewer.timestamp && (
                              <small className="text-muted d-inline-flex align-items-center gap-1">
                                <FaClock size={10} />
                                {formatDate(viewer.timestamp)}
                              </small>
                            )}
                          </div>
                        </div>

                        <span className="badge rounded-pill text-bg-light text-dark px-3 py-2 flex-shrink-0">
                          Visiteur
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="modal-footer border-0 pt-1">
              <button
                type="button"
                className="btn btn-light px-4 rounded-pill"
                onClick={onHide}
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ViewersModal;