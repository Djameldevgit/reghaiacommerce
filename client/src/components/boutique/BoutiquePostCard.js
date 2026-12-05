import React, { useState, useEffect, useRef } from 'react';
import { Modal, Form, Button } from 'react-bootstrap';
import { useHistory } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FaStore, FaCheckCircle, FaMapMarkerAlt, FaCrown, FaFlag,
  FaEllipsisV, FaEdit, FaTrash, FaToggleOff, FaCreditCard,
  FaPhoneAlt, FaUserPlus, FaUserCheck, FaBoxOpen
} from 'react-icons/fa';
import { deleteBoutique, followBoutique } from '../../redux/actions/boutiqueAction';
import { GLOBALTYPES } from '../../redux/actions/globalTypes';

/* ═══════════════════════════════════════════════════════════════
   ESTILOS INTEGRADOS
   ═══════════════════════════════════════════════════════════════ */
const CARD_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=DM+Sans:wght@400;500;600;700;800&display=swap');

  .bc-root {
    font-family: 'DM Sans', 'Segoe UI', sans-serif;
    --bc-t: all 0.22s cubic-bezier(0.4,0,0.2,1);
    height: 100%;
    position: relative;
  }

  .bc-root--menu-open {
    z-index: 1050;
  }

  /* ── Card wrapper ─────────────────────────────────────── */
  .bc-card {
    position: relative;
    border-radius: 20px;
    overflow: hidden;
    background: #fff;
    border: 1.5px solid #f1f5f9;
    box-shadow: 0 4px 16px rgba(0,0,0,0.07);
    cursor: pointer;
    transition: var(--bc-t);
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .bc-card:hover {
    transform: translateY(-4px);
    box-shadow: 0 14px 32px rgba(0,0,0,0.12);
    border-color: transparent;
  }

  .bc-card--inactive { opacity: 0.55; filter: grayscale(40%); }

  /* ── Header / banner ──────────────────────────────────── */
  .bc-banner {
    position: relative;
    height: 110px;
    background-size: cover;
    background-position: center;
    flex-shrink: 0;
  }

  .bc-banner-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(160deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.48) 100%);
  }

  /* Badges superiores */
  .bc-badges-tl {
    position: absolute;
    top: 10px;
    left: 10px;
    display: flex;
    gap: 5px;
    z-index: 3;
  }

  .bc-badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 3px 9px;
    border-radius: 50px;
    font-size: 0.67rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    border: 1px solid rgba(255,255,255,0.25);
    backdrop-filter: blur(6px);
  }

  .bc-badge--verified {
    background: rgba(16,185,129,0.88);
    color: #fff;
  }

  .bc-badge--plan-premium {
    background: rgba(245,158,11,0.92);
    color: #fff;
  }

  .bc-badge--plan-basique {
    background: rgba(59,130,246,0.88);
    color: #fff;
  }

  .bc-badge--plan-gratuit {
    background: rgba(107,114,128,0.80);
    color: #fff;
  }

  .bc-badge-tr {
    position: absolute;
    top: 10px;
    right: 10px;
    display: flex;
    align-items: center;
    gap: 6px;
    z-index: 20;
  }

  .bc-manage-wrap {
    position: relative;
    z-index: 30;
  }

  .bc-manage-btn {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    border: 1.5px solid rgba(255,255,255,0.75);
    background: rgba(17,24,39,0.78);
    color: #fff;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    backdrop-filter: blur(6px);
    transition: var(--bc-t);
  }

  .bc-manage-btn:hover {
    background: rgba(17,24,39,0.95);
    transform: scale(1.06);
  }

  /* Menú desplegable siempre por encima del logo/avatar */
  .bc-manage-menu {
    position: fixed !important;
    top: 50% !important;
    left: 50% !important;
    right: auto !important;
    bottom: auto !important;
    transform: translate(-50%, -50%) !important;
    min-width: 215px;
    max-width: 90vw;
    border-radius: 14px !important;
    padding: 6px !important;
    background: #fff !important;
    box-shadow: 0 20px 50px rgba(17,24,39,0.32) !important;
    z-index: 2000 !important;
    display: block !important;
  }

  .bc-manage-item {
    width: 100%;
    border: none;
    background: transparent;
    border-radius: 9px;
    padding: 9px 12px;
    font-size: 0.85rem;
    font-weight: 600;
    color: #1f2937;
    display: flex;
    align-items: center;
    gap: 8px;
    text-align: left;
    cursor: pointer;
    transition: background-color 0.15s ease;
  }

  .bc-manage-item:hover {
    background: #f3f4f6;
  }

  .bc-manage-item--danger {
    color: #dc2626;
  }

  .bc-manage-item--danger:hover {
    background: #fef2f2;
  }

  /* ── Logo ─────────────────────────────────────────────── */
  .bc-logo-wrap {
    position: relative;
    display: flex;
    justify-content: center;
    margin-top: -46px;
    margin-bottom: 0;
    z-index: 4;
    flex-shrink: 0;
  }

  .bc-logo {
    width: 90px;
    height: 90px;
    border-radius: 50%;
    background: #fff;
    border: 3px solid #fff;
    outline: 3px solid rgba(255,255,255,0.5);
    outline-offset: 2px;
    box-shadow: 0 6px 22px rgba(0,0,0,0.18), 0 0 0 5px rgba(255,255,255,0.55);
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: var(--bc-t);
    flex-shrink: 0;
  }

  .bc-card:hover .bc-logo { transform: scale(1.05); }

  .bc-logo img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .bc-logo-dot {
    position: absolute;
    bottom: 4px;
    right: calc(50% - 46px);
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 2.5px solid #fff;
    background: #10b981;
  }

  .bc-logo-dot--inactive { background: #9ca3af; }

  /* ── Body inferior (izquierda, 4 filas compactas, salto de línea automático) ── */
  .bc-info-body {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    text-align: left;
    padding: 8px 14px 12px;
    flex: 1;
    min-height: 0;
    background: #fff;
    gap: 4px;
  }

  .bc-top-strip {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-height: 18px;
  }

  .bc-row-wrap {
    overflow-wrap: anywhere;
    word-break: break-word;
    white-space: normal;
  }

  /* Fila 1: Nombre en mayúsculas */
  .bc-row-name {
    font-size: 0.92rem;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    color: #111827;
    margin: 0;
    line-height: 1.25;
  }

  /* Fila 2: Slogan */
  .bc-row-slogan {
    font-size: 0.78rem;
    color: #4b5563;
    background: #f9fafb;
    padding: 3px 8px;
    border-radius: 6px;
    margin: 0;
    line-height: 1.3;
  }

  /* Fila 3: Wilaya, commune y número de productos en la misma fila */
  .bc-row-meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 0.76rem;
    color: #374151;
    background: #f9fafb;
    padding: 4px 8px;
    border-radius: 6px;
    margin: 0;
    line-height: 1.3;
  }

  .bc-meta-loc {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    flex: 1 1 auto;
    min-width: 0;
  }

  .bc-meta-prod {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-weight: 600;
    color: #111827;
    background: #eef2f6;
    padding: 2px 7px;
    border-radius: 5px;
    flex-shrink: 0;
  }

  /* Fila 4: Teléfono y botón Suivre */
  .bc-row-bottom {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: auto;
    padding-top: 6px;
    border-top: 1px solid #f1f5f9;
  }

  .bc-phone {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    font-size: 0.78rem;
    font-weight: 600;
    color: #111827;
    background: #f3f4f6;
    padding: 4px 8px;
    border-radius: 8px;
    flex: 1 1 auto;
    min-width: 0;
  }

  .bc-follow-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 4px 11px;
    border-radius: 50px;
    border: 1px solid #111827;
    background: #fff;
    color: #111827;
    font-size: 0.75rem;
    font-weight: 700;
    cursor: pointer;
    transition: var(--bc-t);
    flex-shrink: 0;
  }

  .bc-follow-btn:hover {
    background: #f3f4f6;
  }

  .bc-follow-btn--active {
    background: #111827;
    color: #fff;
  }

  .bc-report-trigger {
    border: none;
    background: transparent;
    color: #6b7280;
    padding: 2px 5px;
    border-radius: 6px;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
  }

  .bc-report-trigger:hover {
    background: #f3f4f6;
    color: #111827;
  }

  /* ── Animación entrada card ───────────────────────────── */
  .bc-card { animation: bcFadeUp 0.28s ease both; }

  @keyframes bcFadeUp {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* ── Mobile ───────────────────────────────────────────── */
  @media (max-width: 480px) {
    .bc-banner  { height: 90px; }
    .bc-logo    { width: 78px; height: 78px; }
    .bc-logo-wrap { margin-top: -40px; }
    .bc-row-name { font-size: 0.86rem; }
    .bc-info-body { padding: 8px 11px 10px; }
  }
`;

/* ─── helpers ──────────────────────────────────────────────── */
const adjustColor = (hex, pct) => {
  try {
    const n = parseInt(hex.replace('#', ''), 16), a = Math.round(2.55 * pct);
    const r = Math.min(255, Math.max(0, (n >> 16) + a));
    const g = Math.min(255, Math.max(0, ((n >> 8) & 0xff) + a));
    const b = Math.min(255, Math.max(0, (n & 0xff) + a));
    return `#${(0x1000000 + r * 0x10000 + g * 0x100 + b).toString(16).slice(1)}`;
  } catch { return hex; }
};

const CATEGORY_COLORS = {
  automobiles: '#f97316', véhicules: '#f97316',
  informatique: '#06b6d4', téléphonie: '#06b6d4',
  maison: '#f59e0b', meubles: '#f59e0b',
  mode: '#ec4899', vêtements: '#ec4899',
  santé: '#10b981', beauté: '#10b981',
  immobilier: '#8b5cf6', alimentaire: '#f97316',
  sport: '#3b82f6', services: '#6366f1',
};

/* ═══════════════════════════════════════════════════════════════
   COMPONENTE PRINCIPAL
   ═══════════════════════════════════════════════════════════════ */
const BoutiquePostCard = ({ boutique, showActions = true, canManage = false, onDeleted }) => {
  const history  = useHistory();
  const dispatch = useDispatch();
  const auth     = useSelector(s => s.auth);

  const [imageError,      setImageError]      = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting,      setIsDeleting]      = useState(false);
  const [isFollowing,     setIsFollowing]     = useState(false);
  const [isFollowLoading, setIsFollowLoading] = useState(false);
  const [showMenu,        setShowMenu]        = useState(false);

  const menuRef = useRef(null);

  useEffect(() => {
    const followers = Array.isArray(boutique?.followers) ? boutique.followers : [];
    const uid = auth?.user?._id;
    if (uid) {
      setIsFollowing(followers.some((f) => String(f?._id || f) === String(uid)));
    }
  }, [boutique?.followers, auth?.user?._id]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const rawBanner = boutique?.header_images?.[0]?.url || boutique?.header_images?.[0];
    if (!rawBanner) {
      setImageError(true);
      return;
    }
    setImageError(false);
    const img = new Image();
    img.src = rawBanner;
    img.onerror = () => setImageError(true);
  }, [boutique?.header_images]);

  if (!boutique) return null;

  const currentUserId = auth?.user?._id;
  const ownerId = boutique?.user?._id || boutique?.user || boutique?.proprietaire?._id;
  const isOwner = Boolean(currentUserId && ownerId && String(currentUserId) === String(ownerId));
  const isAdmin = auth?.user?.role === 'admin';
  const showManageMenu = canManage || isOwner || isAdmin;

  const logo      = boutique.images?.[0]?.url || boutique.images?.[0] || null;
  const banner    = (!imageError && (boutique.header_images?.[0]?.url || boutique.header_images?.[0])) || null;
  const theme     = boutique.couleur_theme || CATEGORY_COLORS[(boutique.categorie || '').toLowerCase()] || '#2563eb';
  const themeDark = adjustColor(theme, -20);
  const isActive  = boutique.isActive !== false;

  const planLabel = { premium:'Premium', basique:'Basique', gratuit:'Gratuit' }[boutique.plan] || 'Pro';
  const planClass = `bc-badge--plan-${boutique.plan || 'gratuit'}`;

  const sloganText =
    boutique?.slogan_boutique ||
    boutique?.slogan ||
    '';

  const locationText = [
    boutique?.wilaya || boutique?.proprietaire?.wilaya,
    boutique?.commune || boutique?.proprietaire?.commune
  ]
    .filter(Boolean)
    .join(', ');

  const productCount = Number(
    boutique?.stats?.produits ??
    boutique?.productsCount ??
    (Array.isArray(boutique?.produits) ? boutique.produits.length : 0)
  ) || 0;

  const productLabel = `${productCount} produit${productCount > 1 ? 's' : ''}`;

  const phoneText =
    boutique?.telephone ||
    boutique?.phone ||
    boutique?.proprietaire?.telephone ||
    'Non renseigné';

  const handleClick = (e) => {
    if (showMenu || showReportModal || showDeleteModal) return;
    if (
      e.target.closest('.bc-follow-btn') ||
      e.target.closest('.bc-report-trigger') ||
      e.target.closest('.bc-manage-wrap') ||
      e.target.closest('.bc-manage-menu')
    ) return;
    history.push(`/boutique/${boutique._id}`);
  };

  const handleFollow = async (e) => {
    e.stopPropagation();
    if (isFollowLoading) return;
    if (!auth?.token || !auth?.user) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'Connectez-vous pour suivre cette boutique' }
      });
      return;
    }
    setIsFollowLoading(true);
    try {
      if (typeof followBoutique === 'function') {
        await dispatch(followBoutique({ id: boutique._id, auth }));
      }
      setIsFollowing((prev) => !prev);
    } finally {
      setIsFollowLoading(false);
    }
  };

  const handleEdit = (e) => {
    e.stopPropagation();
    setShowMenu(false);
    history.push(`/edit-boutique/${boutique._id}`);
  };

  const handleActivate = (e) => {
    e.stopPropagation();
    setShowMenu(false);
    if (!boutique.isActive && !boutique.pendiente) {
      history.push(`/payment-boutique/${boutique._id}`, {
        boutiqueName: boutique.nom_boutique,
        boutiqueId: boutique._id
      });
    } else if (boutique.isActive) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { info: 'Votre boutique est déjà active.' }
      });
    } else {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { info: 'Votre boutique est en attente de vérification.' }
      });
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await dispatch(deleteBoutique({ boutiqueId: boutique._id, auth }));
      setShowDeleteModal(false);
      if (typeof onDeleted === 'function') onDeleted(boutique._id);
      dispatch({ type: GLOBALTYPES.ALERT, payload: { success: 'Boutique supprimée avec succès!' } });
    } catch (error) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: error?.response?.data?.message || 'Erreur lors de la suppression' }
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const submitReport = () => {
    setShowReportModal(false);
    dispatch({ type: GLOBALTYPES.ALERT, payload: { success: 'Boutique signalée. Merci!' } });
  };

  return (
    <>
      <style>{CARD_STYLES}</style>

      <div
        className={`bc-root ${showMenu ? 'bc-root--menu-open' : ''}`}
        style={{ '--bc-color': theme, '--bc-color-dark': themeDark }}
      >
        <div
          className={`bc-card ${!isActive ? 'bc-card--inactive' : ''}`}
          onClick={handleClick}
        >

          {/* ══ BANNER ══════════════════════════════════════ */}
          <div
            className="bc-banner"
            style={banner
              ? { backgroundImage: `url(${banner})` }
              : { background: `linear-gradient(135deg, ${theme} 0%, ${adjustColor(theme, 28)} 100%)` }
            }
          >
            {banner && <div className="bc-banner-overlay" />}

            <div className="bc-badges-tl">
              {boutique.isVerified && (
                <span className="bc-badge bc-badge--verified">
                  <FaCheckCircle size={9} />Vérifié
                </span>
              )}
            </div>

            <div className="bc-badge-tr" ref={menuRef}>
              <span className={`bc-badge ${planClass}`}>
                {boutique.plan === 'premium' && <FaCrown size={9} />}
                {planLabel}
              </span>

              {showManageMenu && (
                <div className="bc-manage-wrap" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="bc-manage-btn"
                    title="Gérer la boutique"
                    aria-expanded={showMenu}
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowMenu((prev) => !prev);
                    }}
                  >
                    <FaEllipsisV size={12} />
                  </button>

                  {showMenu && (
                    <div
                      className="dropdown-menu bc-manage-menu border-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button type="button" className="bc-manage-item" onClick={handleEdit}>
                        <FaEdit className="text-primary" />
                        <span>Modifier</span>
                      </button>

                      {!boutique.pendiente && (
                        <button type="button" className="bc-manage-item" onClick={handleActivate}>
                          {isActive ? (
                            <>
                              <FaToggleOff className="text-success" />
                              <span>Active</span>
                            </>
                          ) : (
                            <>
                              <FaCreditCard className="text-warning" />
                              <span>Activer</span>
                            </>
                          )}
                        </button>
                      )}

                      <hr className="dropdown-divider my-1" />

                      <button
                        type="button"
                        className="bc-manage-item bc-manage-item--danger"
                        onClick={(e) => {
                          e.stopPropagation();
                          setShowMenu(false);
                          setShowDeleteModal(true);
                        }}
                      >
                        <FaTrash />
                        <span>Supprimer</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* ══ LOGO ════════════════════════════════════════ */}
          <div className="bc-logo-wrap">
            <div className="bc-logo" style={{ borderColor: theme, outlineColor: `${theme}40` }}>
              {logo
                ? <img src={logo} alt={boutique.nom_boutique} onError={e => { e.currentTarget.style.display = 'none'; }} />
                : <FaStore size={34} color={theme} />
              }
            </div>
            <div className={`bc-logo-dot ${!isActive ? 'bc-logo-dot--inactive' : ''}`} />
          </div>

          {/* ══ PARTE INFERIOR (4 FILAS, EXPANSIÓN AUTOMÁTICA ABAJO) ══ */}
          <div className="bc-info-body">
            {showActions && (
              <div className="bc-top-strip">
                <button
                  type="button"
                  className="bc-report-trigger"
                  onClick={e => { e.stopPropagation(); setShowReportModal(true); }}
                  title="Signaler"
                >
                  <FaFlag size={11} />
                </button>
              </div>
            )}

            {/* Fila 1: Nombre de la boutique en mayúsculas */}
            <div className="bc-row-name bc-row-wrap">
              {boutique.nom_boutique}
            </div>

            {/* Fila 2: Slogan */}
            {sloganText && (
              <div className="bc-row-slogan bc-row-wrap">
                {sloganText}
              </div>
            )}

            {/* Fila 3: Wilaya, commune y número de productos en la misma fila */}
            <div className="bc-row-meta">
              <div className="bc-meta-loc bc-row-wrap">
                <FaMapMarkerAlt size={11} className="flex-shrink-0" />
                <span>{locationText || 'Algérie'}</span>
              </div>
              <div className="bc-meta-prod flex-shrink-0">
                <FaBoxOpen size={11} />
                <span>{productLabel}</span>
              </div>
            </div>

            {/* Fila 4: Teléfono y botón Suivre */}
            <div className="bc-row-bottom">
              <div className="bc-phone bc-row-wrap">
                <FaPhoneAlt size={11} className="flex-shrink-0" />
                <span>{phoneText}</span>
              </div>

              {showActions && (
                <button
                  type="button"
                  className={`bc-follow-btn ${isFollowing ? 'bc-follow-btn--active' : ''}`}
                  onClick={handleFollow}
                  disabled={isFollowLoading}
                >
                  {isFollowing ? (
                    <>
                      <FaUserCheck size={11} />
                      Suivi
                    </>
                  ) : (
                    <>
                      <FaUserPlus size={11} />
                      Suivre
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

        </div>
      </div>

      {/* ── Modal confirmación eliminar ─────────────────── */}
      <Modal show={showDeleteModal} onHide={() => setShowDeleteModal(false)} centered>
        <Modal.Header closeButton style={{ borderBottom:'1px solid #f1f5f9', background:'#fafbfc' }}>
          <Modal.Title style={{ fontSize:'1rem', fontWeight:'800', fontFamily:'DM Sans,sans-serif' }}>
            Supprimer la boutique
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding:'20px 24px' }}>
          <p style={{ fontSize:'0.88rem', color:'#4b5563', marginBottom:0 }}>
            Voulez-vous vraiment supprimer <strong>{boutique.nom_boutique}</strong> ? Cette action est irréversible.
          </p>
        </Modal.Body>
        <Modal.Footer style={{ border:'none', background:'#fafbfc', padding:'12px 24px', gap:'8px' }}>
          <Button
            variant="light"
            disabled={isDeleting}
            onClick={() => setShowDeleteModal(false)}
            style={{ borderRadius:'10px', fontFamily:'DM Sans,sans-serif', fontWeight:'600', fontSize:'0.84rem' }}
          >
            Annuler
          </Button>
          <Button
            variant="danger"
            disabled={isDeleting}
            onClick={handleConfirmDelete}
            style={{ borderRadius:'10px', fontFamily:'DM Sans,sans-serif', fontWeight:'700', fontSize:'0.84rem' }}
          >
            {isDeleting ? 'Suppression...' : 'Supprimer'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* ── Modal signalement ───────────────────────────── */}
      <Modal show={showReportModal} onHide={() => setShowReportModal(false)} centered>
        <Modal.Header closeButton style={{ borderBottom:'1px solid #f1f5f9', background:'#fafbfc' }}>
          <Modal.Title style={{ fontSize:'1rem', fontWeight:'800', fontFamily:'DM Sans,sans-serif' }}>
            Signaler la boutique
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ padding:'20px 24px' }}>
          <p style={{ fontSize:'0.88rem', color:'#4b5563', marginBottom:'14px' }}>
            Voulez-vous signaler <strong>{boutique.nom_boutique}</strong> ?
          </p>
          <Form.Group>
            <Form.Label style={{ fontSize:'0.82rem', fontWeight:'600', color:'#374151' }}>
              Raison du signalement
            </Form.Label>
            <Form.Select
              id="reportReason"
              style={{ borderRadius:'10px', border:'1.5px solid #e5e7eb', fontSize:'0.84rem', fontFamily:'DM Sans,sans-serif' }}
            >
              <option>Contenu inapproprié</option>
              <option>Boutique frauduleuse</option>
              <option>Spam ou publicité</option>
              <option>Autre raison</option>
            </Form.Select>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer style={{ border:'none', background:'#fafbfc', padding:'12px 24px', gap:'8px' }}>
          <Button variant="light" onClick={() => setShowReportModal(false)}
            style={{ borderRadius:'10px', fontFamily:'DM Sans,sans-serif', fontWeight:'600', fontSize:'0.84rem' }}>
            Annuler
          </Button>
          <Button onClick={submitReport}
            style={{ borderRadius:'10px', background: theme, border:'none',
              fontFamily:'DM Sans,sans-serif', fontWeight:'700', fontSize:'0.84rem' }}>
            Signaler
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  );
};

export default BoutiquePostCard;