import React, { useEffect, useState, useCallback } from 'react';
import { FaHeart, FaUser } from 'react-icons/fa';
import './boutiqueModals.css';

const LikesModal = ({ show, onHide, boutiqueId, boutiqueName, token }) => {
  const [likes, setLikes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const loadLikes = useCallback(async () => {
    if (!boutiqueId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/boutique/${boutiqueId}/likes/list`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (data.success) {
        setLikes(Array.isArray(data.likes) ? data.likes : []);
      } else {
        setError(data.message || 'Erreur lors du chargement');
      }
    } catch (err) {
      setError('Impossible de charger la liste des likes');
      console.error('Error loading likes:', err);
    } finally {
      setLoading(false);
    }
  }, [boutiqueId, token]);

  useEffect(() => {
    if (show && boutiqueId) {
      loadLikes();
    }
  }, [show, boutiqueId, loadLikes]);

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
                <div className="bg-danger bg-opacity-10 p-2 rounded-circle flex-shrink-0">
                  <FaHeart className="text-danger" size={18} />
                </div>
                <div className="min-w-0">
                  <h5 className="modal-title mb-0 text-truncate">J'aime</h5>
                  <small className="text-muted d-block text-truncate">
                    {boutiqueName} • {likes.length} {likes.length > 1 ? 'likes' : 'like'}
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
                  <div className="spinner-border spinner-border-sm text-danger" role="status">
                    <span className="visually-hidden">Chargement...</span>
                  </div>
                  <p className="text-muted small mt-2 mb-0">Chargement des likes...</p>
                </div>
              ) : error ? (
                <div className="d-flex flex-column align-items-center justify-content-center text-center py-4">
                  <div className="text-danger mb-2 fs-4">⚠️</div>
                  <p className="text-muted small mb-2">{error}</p>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={loadLikes}
                  >
                    Réessayer
                  </button>
                </div>
              ) : likes.length === 0 ? (
                <div className="d-flex flex-column align-items-center justify-content-center text-center py-5">
                  <div className="boutique-empty-icon mb-2">💔</div>
                  <p className="text-muted mb-1">Aucun like pour le moment</p>
                  <small className="text-muted">Soyez le premier à aimer cette boutique !</small>
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {likes.map((like) => (
                    <li
                      key={like._id}
                      className="list-group-item border-0 px-0 py-1 bg-transparent"
                    >
                      <div className="boutique-user-row">
                        {like.avatar ? (
                          <img
                            src={like.avatar}
                            alt={like.name || like.username || 'Avatar'}
                            className="boutique-avatar"
                          />
                        ) : (
                          <div className="boutique-avatar-fallback bg-light">
                            <FaUser className="text-secondary" size={18} />
                          </div>
                        )}

                        <div className="boutique-user-info">
                          <div className="fw-semibold text-truncate">
                            {like.name || like.username || 'Utilisateur'}
                          </div>
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <small className="text-muted text-truncate">
                              @{like.username || 'utilisateur'}
                            </small>
                            {like.createdAt && (
                              <small className="text-muted d-inline-flex align-items-center gap-1">
                                <FaHeart size={10} className="text-danger" />
                                {new Date(like.createdAt).toLocaleDateString('fr-FR', {
                                  day: 'numeric',
                                  month: 'short',
                                })}
                              </small>
                            )}
                          </div>
                        </div>

                        <FaHeart className="text-danger flex-shrink-0" size={16} />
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

export default LikesModal;