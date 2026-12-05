// components/boutique/boutiquePost/BoutiqueProductCard.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useHistory } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FaStore, FaMapMarkerAlt, FaClock, FaEdit, FaTrash, FaArchive,
  FaHeart, FaRegHeart, FaShare, FaWhatsapp, FaFacebook, FaTwitter, FaCopy, FaCheck,
  FaStar, FaRegStar, FaEllipsisV, FaShoppingCart, FaPhoneAlt, FaCommentDots
} from 'react-icons/fa';
import { deleteBoutiqueProduct, updateBoutiqueProduct } from '../../redux/actions/boutiqueProductAction';
import { buyProduct } from '../../redux/actions/cartAction';
import { GLOBALTYPES } from '../../redux/actions/globalTypes';

const NON_CART_CATEGORIES = ['immobilier', 'vehicules', 'vehicule', 'immobilier-location'];

const canUseCartForProduct = (post, boutique) => {
  if (!post) return false;
  const boutiqueId = boutique?._id || post?.boutique?._id || post?.boutique;
  if (!boutiqueId) return false;
  if (post?.allowCart === false) return false;

  const rawCategory =
    post?.categorie ||
    post?.category?.slug ||
    post?.category?.name ||
    boutique?.subCategory ||
    '';

  const normalized = String(rawCategory).toLowerCase().trim();
  if (NON_CART_CATEGORIES.some((slug) => normalized.includes(slug))) {
    return false;
  }

  return true;
};

const BoutiqueProductCard = ({ post, boutique }) => {
  const history = useHistory();
  const dispatch = useDispatch();

  const { auth, cart } = useSelector((state) => state);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLiking, setIsLiking] = useState(false);
  const [isAddingCart, setIsAddingCart] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showMenu, setShowMenu] = useState(false);

  const menuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (!post) return null;

  const currentUserId = auth?.user?._id;
  const boutiqueOwnerId = boutique?.user?._id || boutique?.user;
  const productCreatorId = post?.user?._id || post?.user;

  const isBoutiqueOwner = Boolean(currentUserId && boutiqueOwnerId && String(currentUserId) === String(boutiqueOwnerId));
  const isProductCreator = Boolean(currentUserId && productCreatorId && String(currentUserId) === String(productCreatorId));
  const isAdmin = auth?.user?.role === 'admin';
  const canEdit = isBoutiqueOwner || isProductCreator || isAdmin;

  const likesArray = Array.isArray(post?.likes) ? post.likes : [];
  const isLiked = currentUserId ? likesArray.some((id) => String(id?._id || id) === String(currentUserId)) : false;
  const mainColor = boutique?.couleur_theme || '#6366F1';
  const isActive = post?.isActive !== false;
  const showCartIcon = canUseCartForProduct(post, boutique);
  const outOfStock = typeof post?.stock === 'number' && post.stock <= 0;

  const cartItem = cart?.items?.find((item) => {
    const itemProdId = typeof item?.product === 'object' ? item?.product?._id : item?.product;
    const targetId = (itemProdId || item?.postId || item?._id)?.toString();
    return Boolean(targetId && post?._id && targetId === post._id.toString());
  });
  const isInCart = Boolean(cartItem);
  const cartQty = cartItem?.quantity || 0;

  const stopPropagation = (e) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const handleCardClick = (e) => {
    if (showMenu || showDeleteModal || showShareModal) return;
    if (
      e.target.closest('button') ||
      e.target.closest('a') ||
      e.target.closest('.menu-button') ||
      e.target.closest('.dropdown-menu')
    ) {
      return;
    }
    if (post?._id) {
      history.push(`/product/${post._id}`);
    }
  };

  const handleAddToCart = async (e) => {
    stopPropagation(e);
    if (isAddingCart || cart?.loading) return;

    if (!auth?.token || !auth?.user) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'Connectez-vous pour ajouter des produits au panier' }
      });
      return;
    }

    if (outOfStock) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'Produit en rupture de stock' }
      });
      return;
    }

    const stepQty = isInCart ? 1 : (post?.minOrder || 1);
    if (typeof post?.stock === 'number' && cartQty + stepQty > post.stock) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: `Stock maximum atteint (${post.stock})` }
      });
      return;
    }

    setIsAddingCart(true);
    try {
      const ok = await dispatch(
        buyProduct({
          post,
          auth,
          quantity: stepQty
        })
      );
      if (ok) {
        dispatch({
          type: GLOBALTYPES.ALERT,
          payload: {
            success: isInCart
              ? `🛒 Quantité mise à jour dans le panier (${cartQty + stepQty})`
              : '🛒 Produit ajouté au panier'
          }
        });
      }
    } finally {
      setIsAddingCart(false);
    }
  };

  const handleEdit = (e) => {
    stopPropagation(e);
    setShowMenu(false);
    const editUrl = `/boutique/${boutique?._id}/products/edit/${post?._id}`;
    history.push({
      pathname: editUrl,
      state: {
        isEdit: true,
        postData: post,
        boutiqueData: boutique
      }
    });
  };

  const handleDelete = async (e) => {
    stopPropagation(e);
    setIsDeleting(true);

    if (!auth?.token) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'Veuillez vous reconnecter pour supprimer ce produit' }
      });
      setIsDeleting(false);
      return;
    }

    try {
      await dispatch(deleteBoutiqueProduct({
        boutiqueId: boutique?._id,
        productId: post?._id,
        auth
      }));
      setShowDeleteModal(false);
      setShowMenu(false);
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: '✅ Produit supprimé avec succès!' }
      });
    } catch (error) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: error?.response?.data?.message || 'Erreur lors de la suppression' }
      });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleActive = async (e) => {
    stopPropagation(e);
    setShowMenu(false);

    if (!auth?.token) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'Veuillez vous reconnecter pour modifier ce produit' }
      });
      return;
    }

    try {
      await dispatch(updateBoutiqueProduct({
        boutiqueId: boutique?._id,
        productId: post?._id,
        productData: { isActive: !post?.isActive },
        auth
      }));
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: post?.isActive ? '📦 Produit désactivé' : '📦 Produit activé' }
      });
    } catch (error) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: error?.response?.data?.message || 'Erreur lors de la modification' }
      });
    }
  };

  const handleLike = async (e) => {
    stopPropagation(e);
    setShowMenu(false);
    if (isLiking) return;
    setIsLiking(true);
    try {
      console.log(`${isLiked ? 'Unlike' : 'Like'} producto:`, post?._id);
    } finally {
      setIsLiking(false);
    }
  };

  const handleShare = (e) => {
    stopPropagation(e);
    setShowMenu(false);
    setShowShareModal(true);
  };

  const handleContactPhone = (e) => {
    stopPropagation(e);
    const phone =
      post?.telephone ||
      boutique?.telephone ||
      boutique?.phone ||
      boutique?.proprietaire?.telephone ||
      '';
    if (!phone) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { info: 'Numéro non renseigné' }
      });
      return;
    }
    window.location.href = `tel:${String(phone).replace(/\s+/g, '')}`;
  };

  const handleOpenChat = (e) => {
    stopPropagation(e);
    if (!auth?.token || !auth?.user) {
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { error: 'Connectez-vous pour écrire dans le chat' }
      });
      return;
    }
    const sellerId =
      boutique?.user?._id ||
      boutique?.user ||
      post?.user?._id ||
      post?.user;

    if (sellerId) {
      history.push(`/message/${sellerId}`, {
        productId: post?._id,
        productTitle: post?.title,
        boutiqueId: boutique?._id
      });
    } else if (post?._id) {
      history.push(`/product/${post._id}`);
    }
  };

  const getShareUrl = () => `${window.location.origin}/product/${post?._id || ''}`;

  const copyLink = async (e) => {
    stopPropagation(e);
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      dispatch({
        type: GLOBALTYPES.ALERT,
        payload: { success: 'Lien copié dans le presse-papier!' }
      });
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const getImage = () => {
    if (Array.isArray(post?.images) && post.images.length > 0) {
      const firstImage = post.images[0];
      return firstImage?.url || firstImage;
    }
    return null;
  };

  const formatPrice = (price) => {
    if (!price || price === 0) return 'Gratuit';
    return `${Number(price).toLocaleString()} DA`;
  };

  const getEtatLabel = (etat) => {
    const etatMap = {
      'neuf': 'Neuf',
      'comme-neuf': 'Comme neuf',
      'bon-etat': 'Bon état',
      'correct': 'Correct'
    };
    return etatMap[etat] || etat;
  };

  const getEtatColor = (etat) => {
    const colorMap = {
      'neuf': '#28a745',
      'comme-neuf': '#20c997',
      'bon-etat': '#17a2b8',
      'correct': '#ffc107'
    };
    return colorMap[etat] || '#6c757d';
  };

  const getScoreStars = (score) => {
    if (!score && score !== 0) return null;
    const stars = [];
    const roundedScore = Math.round(score);
    for (let i = 1; i <= 5; i++) {
      stars.push(
        i <= roundedScore
          ? <FaStar key={i} size={10} className="text-warning" />
          : <FaRegStar key={i} size={10} className="text-light" />
      );
    }
    return stars;
  };

  const imageUrl = getImage();
  const scoreStars = getScoreStars(post?.score);
  const shareUrl = getShareUrl();

  const locationText = [
    post?.wilaya || boutique?.wilaya,
    post?.commune || boutique?.commune
  ]
    .filter(Boolean)
    .join(', ');

  const createdDateText = post?.createdAt
    ? new Date(post.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
    : '';

  const getCartButtonStyle = () => {
    if (outOfStock || !isActive) {
      return {
        backgroundColor: 'rgba(108, 117, 125, 0.9)',
        color: '#fff',
        border: '2px solid rgba(255,255,255,0.75)'
      };
    }
    if (isInCart) {
      return {
        backgroundColor: '#198754',
        color: '#fff',
        border: '2px solid #fff'
      };
    }
    return {
      backgroundColor: '#ffffff',
      color: mainColor,
      border: '2px solid rgba(255,255,255,0.9)'
    };
  };

  const cartBtnStyle = getCartButtonStyle();
  const cartTooltipText = outOfStock
    ? 'Rupture de stock'
    : isInCart
      ? `Dans le panier (${cartQty}) — Cliquer pour ajouter +1`
      : 'Ajouter au panier';

  return (
    <>
      <div
        className={`card boutique-product-card h-100 border-0 ${!isActive ? 'opacity-50' : ''}`}
        onClick={handleCardClick}
        style={{
          cursor: 'pointer',
          transition: 'all 0.25s ease',
          borderRadius: '16px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
          position: 'relative',
          zIndex: showMenu ? 1050 : 1
        }}
      >
        {/* PARTE SUPERIOR: IMAGEN Y CONTROLES (SIN LIKE/SHARE FLOTANTES) */}
        <div
          className="position-relative"
          style={{
            height: '200px',
            borderTopLeftRadius: '16px',
            borderTopRightRadius: '16px'
          }}
        >
          <div
            className="w-100 h-100"
            style={{
              overflow: 'hidden',
              borderTopLeftRadius: '16px',
              borderTopRightRadius: '16px'
            }}
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={post?.title || 'Produit'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transition: 'transform 0.3s ease'
                }}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = '/uploads/placeholder.jpg';
                }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  backgroundColor: `${mainColor}20`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <FaStore size={48} color={mainColor} />
              </div>
            )}
          </div>

          {/* Estado */}
          {post?.etat && (
            <span
              className="badge position-absolute top-0 start-0 m-2"
              style={{
                backgroundColor: getEtatColor(post.etat),
                padding: '0.3rem 0.75rem',
                borderRadius: '20px',
                fontSize: '0.7rem',
                fontWeight: '500',
                zIndex: 2
              }}
            >
              {getEtatLabel(post.etat)}
            </span>
          )}

          {/* Estrellas de score */}
          {scoreStars && (
            <div
              className="position-absolute top-0 start-50 translate-middle-x mt-2 d-flex gap-1"
              style={{
                backgroundColor: 'rgba(0,0,0,0.6)',
                padding: '0.25rem 0.55rem',
                borderRadius: '20px',
                zIndex: 2
              }}
            >
              {scoreStars}
            </div>
          )}

          {/* ÍCONO FLOTANTE DE CARRITO */}
          {showCartIcon && (
            <button
              type="button"
              className="btn rounded-circle p-0 d-flex align-items-center justify-content-center position-absolute bottom-0 start-0 m-2 shadow"
              title={cartTooltipText}
              aria-label={cartTooltipText}
              onClick={handleAddToCart}
              disabled={isAddingCart || outOfStock || !isActive}
              style={{
                width: '38px',
                height: '38px',
                zIndex: 10,
                transition: 'transform 0.2s ease, background-color 0.25s ease, color 0.25s ease',
                ...cartBtnStyle
              }}
            >
              {isAddingCart ? (
                <span className="spinner-border spinner-border-sm" role="status" />
              ) : isInCart && !outOfStock ? (
                <span className="position-relative d-flex align-items-center justify-content-center w-100 h-100">
                  <FaShoppingCart size={15} />
                  {cartQty > 1 && (
                    <span
                      className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-warning text-dark"
                      style={{ fontSize: '0.6rem', padding: '0.18rem 0.35rem' }}
                    >
                      {cartQty}
                    </span>
                  )}
                </span>
              ) : (
                <FaShoppingCart size={15} />
              )}
            </button>
          )}

          {/* Precio */}
          <span
            className="badge position-absolute bottom-0 end-0 m-2"
            style={{
              backgroundColor: mainColor,
              padding: '0.4rem 0.85rem',
              borderRadius: '20px',
              fontSize: '0.8rem',
              fontWeight: 'bold',
              zIndex: 2,
              boxShadow: '0 2px 8px rgba(0,0,0,0.2)'
            }}
          >
            {formatPrice(post?.price)}
          </span>

          {/* MENÚ DE TRES PUNTOS (INCLUYE J'AIME Y PARTAGER + OPCIONES DE EDICIÓN) */}
          <div
            ref={menuRef}
            className="position-absolute top-0 end-0 m-2"
            style={{ zIndex: 100 }}
          >
            <button
              type="button"
              className="menu-button btn btn-dark rounded-circle p-0 d-flex align-items-center justify-content-center"
              title="Options"
              aria-expanded={showMenu}
              onClick={(e) => {
                stopPropagation(e);
                setShowMenu((prev) => !prev);
              }}
              style={{
                width: '32px',
                height: '32px',
                backgroundColor: 'rgba(0,0,0,0.8)',
                border: '2px solid #fff'
              }}
            >
              <FaEllipsisV size={13} color="#fff" />
            </button>

            {showMenu && (
              <ul
                className="dropdown-menu show shadow border-0 py-2"
                style={{
                  position: 'fixed',
                  top: '50%',
                  left: '50%',
                  right: 'auto',
                  bottom: 'auto',
                  transform: 'translate(-50%, -50%)',
                  minWidth: '195px',
                  maxWidth: '90vw',
                  borderRadius: '12px',
                  zIndex: 2000
                }}
              >
                <li>
                  <button
                    type="button"
                    className="dropdown-item d-flex align-items-center gap-2 py-2"
                    onClick={handleLike}
                    disabled={isLiking}
                  >
                    {isLiked ? (
                      <FaHeart size={14} className="text-danger" />
                    ) : (
                      <FaRegHeart size={14} />
                    )}
                    <span>{isLiked ? "Je n'aime plus" : "J'aime"}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    className="dropdown-item d-flex align-items-center gap-2 py-2"
                    onClick={handleShare}
                  >
                    <FaShare size={14} />
                    <span>Partager</span>
                  </button>
                </li>

                {canEdit && (
                  <>
                    <li><hr className="dropdown-divider my-1" /></li>
                    <li>
                      <button
                        type="button"
                        className="dropdown-item d-flex align-items-center gap-2 py-2"
                        onClick={handleEdit}
                      >
                        <FaEdit size={14} />
                        <span>Modifier</span>
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        className="dropdown-item d-flex align-items-center gap-2 py-2"
                        onClick={handleToggleActive}
                      >
                        <FaArchive size={14} />
                        <span>{isActive ? 'Désactiver' : 'Activer'}</span>
                      </button>
                    </li>
                    <li><hr className="dropdown-divider my-1" /></li>
                    <li>
                      <button
                        type="button"
                        className="dropdown-item d-flex align-items-center gap-2 py-2 text-danger"
                        onClick={(e) => {
                          stopPropagation(e);
                          setShowMenu(false);
                          setShowDeleteModal(true);
                        }}
                      >
                        <FaTrash size={14} />
                        <span>Supprimer</span>
                      </button>
                    </li>
                  </>
                )}
              </ul>
            )}
          </div>
        </div>

        {/* FOOTER / CUERPO EN 3 FILAS COMPACTAS, ALINEADO A LA IZQUIERDA */}
        <div className="card-body d-flex flex-column text-start p-2 p-sm-3" style={{ gap: '6px' }}>
          {/* Fila 1: Título en mayúsculas */}
          <div
            className="fw-bold text-uppercase text-dark"
            style={{
              fontSize: '0.9rem',
              lineHeight: '1.25',
              overflowWrap: 'anywhere',
              wordBreak: 'break-word'
            }}
          >
            {post?.title}
          </div>

          {/* Fila 2: Wilaya, commune y fecha de creación */}
          <div
            className="d-flex align-items-center justify-content-between flex-wrap text-muted small bg-light rounded px-2 py-1"
            style={{ gap: '6px', fontSize: '0.76rem' }}
          >
            <span
              className="d-inline-flex align-items-center"
              style={{ gap: '4px', overflowWrap: 'anywhere', wordBreak: 'break-word' }}
            >
              <FaMapMarkerAlt size={11} className="flex-shrink-0" />
              <span>{locationText || 'Algérie'}</span>
            </span>

            {createdDateText && (
              <span className="d-inline-flex align-items-center flex-shrink-0" style={{ gap: '4px' }}>
                <FaClock size={11} />
                <span>{createdDateText}</span>
              </span>
            )}
          </div>

          {/* Fila 3: Dos partes iguales -> Contactar / Chat */}
          <div className="row g-2 mt-auto pt-1">
            <div className="col-6">
              <button
                type="button"
                className="btn btn-light border btn-sm w-100 d-flex align-items-center justify-content-start text-start text-dark fw-semibold"
                style={{ gap: '6px', fontSize: '0.76rem' }}
                onClick={handleContactPhone}
              >
                <FaPhoneAlt size={11} className="flex-shrink-0" />
                <span className="text-truncate">Appeler</span>
              </button>
            </div>
            <div className="col-6">
              <button
                type="button"
                className="btn btn-light border btn-sm w-100 d-flex align-items-center justify-content-start text-start text-dark fw-semibold"
                style={{ gap: '6px', fontSize: '0.76rem' }}
                onClick={handleOpenChat}
              >
                <FaCommentDots size={12} className="flex-shrink-0" />
                <span className="text-truncate">Chat</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MODAL ELIMINAR (BOOTSTRAP 5) */}
      {showDeleteModal && (
        <>
          <div className="modal-backdrop fade show" style={{ zIndex: 1040 }} />
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            style={{ zIndex: 1050 }}
            onClick={stopPropagation}
          >
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h5 className="modal-title">Confirmer la suppression</h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setShowDeleteModal(false)}
                  />
                </div>
                <div className="modal-body">
                  <p>Êtes-vous sûr de vouloir supprimer le produit <strong>{post?.title}</strong> ?</p>
                  <p className="text-danger small mb-0">Cette action est irréversible.</p>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setShowDeleteModal(false)}
                    disabled={isDeleting}
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger d-flex align-items-center gap-2"
                    onClick={handleDelete}
                    disabled={isDeleting}
                  >
                    {isDeleting && <span className="spinner-border spinner-border-sm" role="status" />}
                    <span>{isDeleting ? 'Suppression...' : 'Supprimer'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* MODAL COMPARTIR (BOOTSTRAP 5) */}
      {showShareModal && (
        <>
          <div className="modal-backdrop fade show" style={{ zIndex: 1040 }} />
          <div
            className="modal fade show d-block"
            tabIndex="-1"
            role="dialog"
            style={{ zIndex: 1050 }}
            onClick={stopPropagation}
          >
            <div className="modal-dialog modal-dialog-centered" role="document">
              <div className="modal-content border-0 shadow">
                <div className="modal-header">
                  <h5 className="modal-title">Partager ce produit</h5>
                  <button
                    type="button"
                    className="btn-close"
                    aria-label="Close"
                    onClick={() => setShowShareModal(false)}
                  />
                </div>
                <div className="modal-body">
                  <div className="d-flex justify-content-around py-3">
                    <button
                      type="button"
                      className="btn btn-success rounded-circle d-flex align-items-center justify-content-center"
                      style={{ width: '50px', height: '50px' }}
                      onClick={(e) => {
                        stopPropagation(e);
                        window.open(`https://wa.me/?text=${encodeURIComponent(`${post?.title || ''} - ${shareUrl}`)}`, '_blank', 'noopener,noreferrer');
                      }}
                    >
                      <FaWhatsapp size={24} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary rounded-circle d-flex align-items-center justify-content-center"
                      style={{ width: '50px', height: '50px' }}
                      onClick={(e) => {
                        stopPropagation(e);
                        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, '_blank', 'noopener,noreferrer');
                      }}
                    >
                      <FaFacebook size={24} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-info text-white rounded-circle d-flex align-items-center justify-content-center"
                      style={{ width: '50px', height: '50px' }}
                      onClick={(e) => {
                        stopPropagation(e);
                        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(post?.title || '')}&url=${encodeURIComponent(shareUrl)}`, '_blank', 'noopener,noreferrer');
                      }}
                    >
                      <FaTwitter size={24} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary rounded-circle d-flex align-items-center justify-content-center"
                      style={{ width: '50px', height: '50px' }}
                      onClick={copyLink}
                    >
                      {copied ? <FaCheck size={24} /> : <FaCopy size={24} />}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      <style>{`
        .boutique-product-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 10px 22px rgba(0,0,0,0.11) !important;
        }
        .boutique-product-card:hover img {
          transform: scale(1.04);
        }
      `}</style>
    </>
  );
};

export default BoutiqueProductCard;