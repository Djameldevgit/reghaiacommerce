// 📂 components/ProductCardHorizontal.jsx - VERSIÓN BOOTSTRAP 5
import React, { useState } from 'react';
import { Link, useHistory } from 'react-router-dom';
import { FaStore, FaEye, FaShoppingBag, FaStar, FaFire, FaTag } from 'react-icons/fa';
import moment from 'moment';

const ProductCardHorizontal = ({ product }) => {
  const history = useHistory();
  const [imageError, setImageError] = useState(false);

  if (!product) return null;

  // ============================================================
  // HELPERS
  // ============================================================
  const getFirstImage = () => {
    if (!product.images || product.images.length === 0) return null;
    const firstImage = product.images[0];
    if (typeof firstImage === 'string') return firstImage;
    if (typeof firstImage === 'object' && firstImage.url) return firstImage.url;
    return null;
  };

  const imageUrl = getFirstImage();
  const themeColor = product.boutique?.couleur_theme || '#6366F1';
  const boutiqueName = product.boutique?.nom_boutique || 'Boutique';
  const boutiqueId = product.boutique?._id;

  // Estados del producto
  const hasPromo = Number(product.oldPrice) > Number(product.price);
  const discountPercent = hasPromo
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;
  const isOutOfStock = product.stock === 0;
  const isFeatured = product.isFeatured === true;
  const isPromoted = product.isPromoted === true;
  const hasRating = Number(product.rating) > 0;

  const handleClick = () => {
    history.push(`/product/${product._id}`);
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div
      className="card border-0 shadow-sm h-100 product-card-h"
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleClick();
        }
      }}
    >
      <div className="d-flex h-100">
        {/* ============================================================ */}
        {/* IMAGEN */}
        {/* ============================================================ */}
        <div className="product-card-h-img-wrapper flex-shrink-0">
          {imageUrl && !imageError ? (
            <img
              src={imageUrl}
              alt={product.title}
              className="product-card-h-img"
              onError={() => setImageError(true)}
              loading="lazy"
            />
          ) : (
            <div className="product-card-h-placeholder">
              <span role="img" aria-label="Produit">
                📦
              </span>
            </div>
          )}

          {/* Badge "Vedette" */}
          {isFeatured && (
            <span
              className="badge bg-warning text-dark position-absolute top-0 start-0 m-1 d-inline-flex align-items-center gap-1"
              style={{ fontSize: '0.6rem' }}
            >
              <FaStar size={8} /> Vedette
            </span>
          )}

          {/* Badge "Rupture" si stock = 0 */}
          {isOutOfStock && (
            <span
              className="badge bg-dark position-absolute top-0 end-0 m-1"
              style={{ fontSize: '0.6rem' }}
            >
              Rupture
            </span>
          )}
        </div>

        {/* ============================================================ */}
        {/* CONTENIDO */}
        {/* ============================================================ */}
        <div className="flex-grow-1 p-2 d-flex flex-column min-w-0">
          {/* TÍTULO */}
          <h6 className="product-card-h-title mb-1">
            {product.title || 'Sans titre'}
          </h6>

          {/* PRECIO + OLDPRICE */}
          <div className="d-flex align-items-baseline gap-1 flex-wrap mb-1">
            <span className="fw-bold product-card-h-price" style={{ color: themeColor }}>
              {Number(product.price || 0).toLocaleString('fr-FR')} DA
            </span>
            {hasPromo && (
              <>
                <small className="text-muted text-decoration-line-through">
                  {Number(product.oldPrice).toLocaleString('fr-FR')}
                </small>
                <span className="badge bg-danger" style={{ fontSize: '0.55rem' }}>
                  -{discountPercent}%
                </span>
              </>
            )}
          </div>

          {/* UNITE / MINORDER */}
          {(product.unite && product.unite !== 'unité') || product.minOrder > 1 ? (
            <small className="text-muted mb-1" style={{ fontSize: '0.65rem' }}>
              {product.unite && product.unite !== 'unité' ? `Vendu par ${product.unite}` : ''}
              {product.unite && product.unite !== 'unité' && product.minOrder > 1 ? ' · ' : ''}
              {product.minOrder > 1 ? `Min. ${product.minOrder}` : ''}
            </small>
          ) : null}

          {/* BOUTIQUE + RATING */}
          <div className="d-flex align-items-center gap-1 flex-wrap mb-1">
            {boutiqueId ? (
              <Link
                to={`/boutique/${boutiqueId}`}
                className="badge rounded-pill text-decoration-none d-inline-flex align-items-center"
                style={{ backgroundColor: themeColor, fontSize: '0.6rem' }}
                onClick={(e) => e.stopPropagation()}
              >
                <FaStore size={8} className="me-1" />
                {boutiqueName.length > 15
                  ? boutiqueName.substring(0, 15) + '...'
                  : boutiqueName}
              </Link>
            ) : (
              <span
                className="badge rounded-pill d-inline-flex align-items-center"
                style={{ backgroundColor: themeColor, fontSize: '0.6rem' }}
              >
                <FaStore size={8} className="me-1" />
                {boutiqueName.length > 15
                  ? boutiqueName.substring(0, 15) + '...'
                  : boutiqueName}
              </span>
            )}

            {hasRating && (
              <span
                className="text-warning d-inline-flex align-items-center gap-1"
                style={{ fontSize: '0.65rem' }}
                title={`${product.rating.toFixed(1)} / 5`}
              >
                <FaStar size={9} />
                {Number(product.rating).toFixed(1)}
              </span>
            )}
          </div>

          {/* PROMOTED */}
          {isPromoted && (
            <small
              className="d-inline-flex align-items-center gap-1 mb-1"
              style={{ fontSize: '0.6rem', color: '#dc2626' }}
            >
              <FaFire size={9} /> Sponsorisé
            </small>
          )}

          {/* FOOTER: VIEWS + SALES + FECHA */}
          <div className="mt-auto d-flex align-items-center justify-content-between text-muted flex-wrap gap-1">
            <div className="d-flex align-items-center gap-2" style={{ fontSize: '0.6rem' }}>
              <span title="Vues">
                <FaEye size={9} className="me-1" />
                {product.views || 0}
              </span>
              {product.sales > 0 && (
                <span title="Ventes">
                  <FaShoppingBag size={9} className="me-1" />
                  {product.sales}
                </span>
              )}
            </div>
            {product.createdAt && (
              <span style={{ fontSize: '0.55rem' }}>
                {moment(product.createdAt).format('DD/MM/YYYY')}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ============================================================ */}
      {/* ESTILOS ESPECÍFICOS (solo lo que Bootstrap no cubre) */}
      {/* ============================================================ */}
      <style jsx="true">{`
        .product-card-h {
          border-radius: 12px;
          transition: transform 0.2s ease, box-shadow 0.2s ease;
          cursor: pointer;
          overflow: hidden;
        }
        .product-card-h:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12) !important;
        }
        .product-card-h:focus {
          outline: none;
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.35) !important;
        }

        .product-card-h-img-wrapper {
          width: 100px;
          min-width: 100px;
          max-width: 100px;
          position: relative;
          background-color: #f5f5f5;
          aspect-ratio: 1 / 1;
          overflow: hidden;
        }

        .product-card-h-img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.3s ease;
        }

        .product-card-h:hover .product-card-h-img {
          transform: scale(1.05);
        }

        .product-card-h-placeholder {
          width: 100%;
          height: 100%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 2rem;
          background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
        }

        .product-card-h-title {
          font-size: 0.85rem;
          font-weight: 600;
          line-height: 1.3;
          color: #1e293b;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .product-card-h-price {
          font-size: 0.85rem;
        }

        .min-w-0 {
          min-width: 0;
        }

        /* Responsive: en pantallas muy pequeñas, la imagen un poco más pequeña */
        @media (max-width: 400px) {
          .product-card-h-img-wrapper {
            width: 85px;
            min-width: 85px;
            max-width: 85px;
          }
          .product-card-h-title {
            font-size: 0.8rem;
          }
        }
      `}</style>
    </div>
  );
};

export default ProductCardHorizontal;