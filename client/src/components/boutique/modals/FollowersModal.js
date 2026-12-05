import React, { useEffect, useState, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { FaUserFriends, FaUserPlus, FaUserCheck } from 'react-icons/fa';
import './boutiqueModals.css';

const FollowersModal = ({ show, onHide, boutiqueId, boutiqueName, token }) => {
  const [followers, setFollowers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [followingUser, setFollowingUser] = useState({});

  const { user } = useSelector((state) => state.auth || {});
  const isAuthenticated = !!user;

  const loadFollowers = useCallback(async () => {
    if (!boutiqueId) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/boutique/${boutiqueId}/followers/list`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await response.json();
      if (data.success) {
        setFollowers(Array.isArray(data.followers) ? data.followers : []);
      } else {
        setError(data.message || 'Erreur lors du chargement');
      }
    } catch (err) {
      setError('Impossible de charger la liste des followers');
      console.error('Error loading followers:', err);
    } finally {
      setLoading(false);
    }
  }, [boutiqueId, token]);

  useEffect(() => {
    if (show && boutiqueId) {
      loadFollowers();
    }
  }, [show, boutiqueId, loadFollowers]);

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

  const handleFollowUser = (userId, currentFollowing) => {
    if (!isAuthenticated) {
      alert('Veuillez vous connecter pour suivre cet utilisateur');
      return;
    }
    setFollowingUser((prev) => ({
      ...prev,
      [userId]: !currentFollowing,
    }));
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
                <div className="bg-success bg-opacity-10 p-2 rounded-circle flex-shrink-0">
                  <FaUserFriends className="text-success" size={18} />
                </div>
                <div className="min-w-0">
                  <h5 className="modal-title mb-0 text-truncate">Followers</h5>
                  <small className="text-muted d-block text-truncate">
                    {boutiqueName} • {followers.length} follower{followers.length > 1 ? 's' : ''}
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
                  <div className="spinner-border spinner-border-sm text-success" role="status">
                    <span className="visually-hidden">Chargement...</span>
                  </div>
                  <p className="text-muted small mt-2 mb-0">Chargement des followers...</p>
                </div>
              ) : error ? (
                <div className="d-flex flex-column align-items-center justify-content-center text-center py-4">
                  <div className="text-danger mb-2 fs-4">⚠️</div>
                  <p className="text-muted small mb-2">{error}</p>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 text-decoration-none"
                    onClick={loadFollowers}
                  >
                    Réessayer
                  </button>
                </div>
              ) : followers.length === 0 ? (
                <div className="d-flex flex-column align-items-center justify-content-center text-center py-5">
                  <div className="boutique-empty-icon mb-2">👥</div>
                  <p className="text-muted mb-1">Aucun follower pour le moment</p>
                  <small className="text-muted">Soyez le premier à suivre cette boutique !</small>
                </div>
              ) : (
                <ul className="list-group list-group-flush">
                  {followers.map((follower) => {
                    const isFollowing = !!followingUser[follower._id];
                    const isSelf = follower._id === user?._id;
                    return (
                      <li
                        key={follower._id}
                        className="list-group-item border-0 px-0 py-1 bg-transparent"
                      >
                        <div className="boutique-user-row">
                          {follower.avatar ? (
                            <img
                              src={follower.avatar}
                              alt={follower.name || follower.username || 'Avatar'}
                              className="boutique-avatar"
                            />
                          ) : (
                            <div className="boutique-avatar-fallback bg-light">
                              <FaUserFriends className="text-secondary" size={18} />
                            </div>
                          )}

                          <div className="boutique-user-info">
                            <div className="fw-semibold text-truncate">
                              {follower.name || follower.username || 'Utilisateur'}
                            </div>
                            <small className="text-muted d-block text-truncate">
                              @{follower.username || 'utilisateur'}
                            </small>
                          </div>

                          {isAuthenticated && !isSelf && (
                            <button
                              type="button"
                              className={`btn btn-sm rounded-pill px-3 flex-shrink-0 boutique-follow-btn ${
                                isFollowing ? 'btn-success' : 'btn-outline-primary'
                              }`}
                              onClick={() => handleFollowUser(follower._id, isFollowing)}
                            >
                              {isFollowing ? (
                                <>
                                  <FaUserCheck size={12} className="me-1" />
                                  Suivi
                                </>
                              ) : (
                                <>
                                  <FaUserPlus size={12} className="me-1" />
                                  Suivre
                                </>
                              )}
                            </button>
                          )}

                          {isSelf && (
                            <span className="badge rounded-pill text-bg-secondary px-3 py-2 flex-shrink-0">
                              Vous
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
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

export default FollowersModal;