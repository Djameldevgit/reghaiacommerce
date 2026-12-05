// components/CATEGORIES/BoutiqueCategoryDisplay.jsx
import React from 'react';
import { FaStore, FaCheckCircle } from 'react-icons/fa';

const isRawId = (value) => {
  if (typeof value !== 'string') return true;
  const trimmed = value.trim();
  if (!trimmed) return true;
  // Evita mostrar IDs numéricos puros o códigos hex tipo ObjectId (24 chars)
  if (/^\d+$/.test(trimmed)) return true;
  if (/^[a-f\d]{24}$/i.test(trimmed)) return true;
  return false;
};

const formatCategoryLabel = (value) => {
  if (!value || isRawId(value)) return '';
  return String(value)
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
};

const BoutiqueCategoryDisplay = ({ categoryData, boutiqueInfo }) => {
  const mainCategory = formatCategoryLabel(
    categoryData?.categoryName ||
      categoryData?.categorieLabel ||
      boutiqueInfo?.categorieName ||
      categoryData?.categorie
  );

  const subCategory = formatCategoryLabel(
    categoryData?.subCategoryName ||
      categoryData?.subCategoryLabel ||
      boutiqueInfo?.subCategoryName ||
      categoryData?.subCategory
  );

  const articleType = formatCategoryLabel(
    categoryData?.articleTypeName ||
      categoryData?.articleTypeLabel ||
      boutiqueInfo?.articleTypeName ||
      categoryData?.articleType
  );

  const hasValidCategory = Boolean(mainCategory || subCategory || articleType);

  if (!hasValidCategory) {
    return (
      <div className="alert alert-warning d-flex align-items-center gap-2 mb-0" role="alert">
        <span>Aucune catégorie définie pour cette boutique.</span>
      </div>
    );
  }

  return (
    <div className="card border-0 bg-light rounded-3">
      <div className="card-body p-3">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 min-w-0">
            <FaStore className="text-primary flex-shrink-0" size={16} />
            <span className="fw-semibold small text-truncate">
              {boutiqueInfo?.nom_boutique || 'Catégorie de la boutique'}
            </span>
          </div>
          <span className="badge text-bg-success d-inline-flex align-items-center gap-1 flex-shrink-0">
            <FaCheckCircle size={10} />
            Fixe
          </span>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          {mainCategory && (
            <span className="badge text-bg-primary px-3 py-2 fs-6 fw-normal">
              {mainCategory}
            </span>
          )}
          {subCategory && (
            <>
              <span className="text-muted fw-bold">/</span>
              <span className="badge text-bg-info text-dark px-3 py-2 fs-6 fw-normal">
                {subCategory}
              </span>
            </>
          )}
          {articleType && (
            <>
              <span className="text-muted fw-bold">/</span>
              <span className="badge text-bg-secondary px-3 py-2 fs-6 fw-normal">
                {articleType}
              </span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default BoutiqueCategoryDisplay;