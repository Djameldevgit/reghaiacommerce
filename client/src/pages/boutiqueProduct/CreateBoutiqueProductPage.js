// src/pages/boutique/CreateBoutiqueProductPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useHistory, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaStore, FaArrowLeft, FaCheckCircle, FaBox, FaTag, FaImage,
  FaInfoCircle, FaTruck, FaClipboardList, FaCreditCard, FaStar,
  FaTimes, FaBarcode, FaLayerGroup, FaPercent, FaHashtag,
} from 'react-icons/fa';

import { getBoutique } from '../../redux/actions/boutiqueAction';
import {
  createBoutiqueProduct,
  updateBoutiqueProduct,
} from '../../redux/actions/boutiqueProductAction';
import { getCategoryTree } from '../../redux/actions/categoryAction';

import BoutiqueCategoryDisplay from '../../components/boutique/BoutiqueCategoryDisplay';
import ImagesStep from './ImagesStep';

// ============================================================
// ESTADOS DEL PRODUCTO
// ============================================================
const ETAT_OPTIONS = [
  { value: 'neuf', label: 'Neuf', icon: '✨', color: '#10b981', description: 'Jamais utilisé, parfait état' },
  { value: 'comme-neuf', label: 'Comme neuf', icon: '🌟', color: '#3b82f6', description: 'Très peu utilisé, impeccable' },
  { value: 'bon-etat', label: 'Bon état', icon: '👍', color: '#f59e0b', description: 'Usure normale, fonctionne parfaitement' },
  { value: 'correct', label: 'Correct', icon: '🆗', color: '#6b7280', description: "Signes d'usage, fonctionnel" },
];

// ============================================================
// UNIDADES DE VENTA
// ============================================================
const UNITES = [
  'unité', 'kg', 'g', 'litre', 'ml', 'paquet', 'boîte', 'carton',
  'm', 'm²', 'm³', 'pièce', 'lot', 'palette',
];

// ============================================================
// TOTAL DE STEPS
// ============================================================
const TOTAL_STEPS = 4;

const CreateBoutiqueProductPage = () => {
  const { boutiqueId, productId } = useParams();
  const history = useHistory();
  const location = useLocation();
  const dispatch = useDispatch();

  const auth = useSelector((state) => state.auth);
  const socket = useSelector((state) => state.socket); // ✅ FIX: socket faltaba
  const currentBoutique = useSelector((state) => state.boutique?.currentBoutique);
  const loading = useSelector((state) => state.boutique?.loading);
  const categoryTree = useSelector((state) => state.category?.categoryTree);
  const categoryLoading = useSelector((state) => state.category?.loading);

  const isEdit = location.state?.isEdit === true || !!productId;
  const productToEdit = location.state?.productData || location.state?.postData || null;

  // ============================================================
  // ESTADOS
  // ============================================================
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    oldPrice: '',
    stock: 1,
    unite: 'unité',
    minOrder: 1,
    reference: '',
    tags: [],
    etat: 'neuf',
    categorie: '',
    subCategory: '',
    articleType: '',
  });
  const [tagInput, setTagInput] = useState('');
  const [specificData, setSpecificData] = useState({});
  const [images, setImages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [alert, setAlert] = useState({ show: false, message: '', variant: 'info' });
  const [dynamicFields, setDynamicFields] = useState([]);
  const [articleTypes, setArticleTypes] = useState([]);
  const [formProgress, setFormProgress] = useState(0);

  // ============================================================
  // PROGRESO DEL FORMULARIO
  // ============================================================
  useEffect(() => {
    let progress = 0;
    if (formData.categorie && formData.subCategory) progress += 20;
    if (formData.title && formData.description) progress += 20;
    if (formData.price) progress += 20;
    if (formData.etat) progress += 10;
    if (formData.stock > 0) progress += 10;
    if (images.length > 0) progress += 20;
    setFormProgress(progress);
  }, [formData, images]);

  // ============================================================
  // CARGA INICIAL
  // ============================================================
  useEffect(() => {
    if (boutiqueId) dispatch(getBoutique(boutiqueId));
    dispatch(getCategoryTree());
  }, [dispatch, boutiqueId]);

  // ============================================================
  // MODO EDICIÓN — CARGAR DATOS
  // ============================================================
  useEffect(() => {
    if (isEdit && productToEdit) {
      setFormData({
        title: productToEdit.title || '',
        description: productToEdit.description || '',
        price: productToEdit.price || '',
        oldPrice: productToEdit.oldPrice || '',
        stock: productToEdit.stock || 1,
        unite: productToEdit.unite || 'unité',
        minOrder: productToEdit.minOrder || 1,
        reference: productToEdit.reference || '',
        tags: Array.isArray(productToEdit.tags) ? productToEdit.tags : [],
        etat: productToEdit.etat || 'neuf',
        categorie: productToEdit.categorie || '',
        subCategory: productToEdit.subCategory || '',
        articleType: productToEdit.articleType || '',
      });

      setSpecificData(productToEdit.categorySpecificData || {});

      if (productToEdit.images && productToEdit.images.length > 0) {
        setImages(
          productToEdit.images.map((img, index) => ({
            url: img.url || img,
            public_id: img.public_id || `existing_${index}`,
            isExisting: true,
          }))
        );
      }

      setCurrentStep(2);
    }
  }, [isEdit, productToEdit]);

  // ============================================================
  // PRECARGA DE CATEGORÍA DESDE LA BOUTIQUE
  // (ya no cargamos wilaya/teléfono: los hereda del backend)
  // ============================================================
  useEffect(() => {
    if (currentBoutique && !isEdit && !formData.categorie) {
      setFormData((prev) => ({
        ...prev,
        categorie: currentBoutique.categorie || '',
        subCategory: currentBoutique.subCategory || '',
        articleType: currentBoutique.articleType || '',
      }));
    }
  }, [currentBoutique, isEdit]);

  // ============================================================
  // CAMPOS DINÁMICOS
  // ============================================================
  const loadDynamicFieldsForArticle = useCallback(
    (articleSlug) => {
      if (!categoryTree || categoryTree.length === 0) return [];

      const findArticleFields = (categories) => {
        for (let cat of categories) {
          if (cat.children) {
            for (let sub of cat.children) {
              if (sub.children) {
                for (let article of sub.children) {
                  if (article.slug === articleSlug || article.name === articleSlug) {
                    return article.fields || [];
                  }
                }
              }
            }
          }
        }
        return [];
      };

      return findArticleFields(categoryTree);
    },
    [categoryTree]
  );

  useEffect(() => {
    if (formData.articleType) {
      setDynamicFields(loadDynamicFieldsForArticle(formData.articleType));
    }
  }, [formData.articleType, loadDynamicFieldsForArticle]);

  // ============================================================
  // ARTICLE TYPES
  // ============================================================
  useEffect(() => {
    if (formData.subCategory && categoryTree) {
      const findArticleTypes = () => {
        for (let cat of categoryTree) {
          if (cat.children) {
            for (let sub of cat.children) {
              if (sub.slug === formData.subCategory || sub.name === formData.subCategory) {
                return (
                  sub.children?.map((child) => ({
                    value: child.slug,
                    label: child.name,
                    icon: child.icon,
                  })) || []
                );
              }
            }
          }
        }
        return [];
      };
      setArticleTypes(findArticleTypes());
    }
  }, [formData.subCategory, categoryTree]);

  // ============================================================
  // HANDLERS
  // ============================================================
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSpecificFieldChange = (e) => {
    const { name, value } = e.target;
    setSpecificData((prev) => ({ ...prev, [name]: value }));
  };

  // Tags: añadir / quitar
  const handleAddTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (!tag) return;
    if (formData.tags.includes(tag)) {
      setTagInput('');
      return;
    }
    if (formData.tags.length >= 10) {
      showAlert('Maximum 10 tags', 'warning');
      return;
    }
    setFormData((prev) => ({ ...prev, tags: [...prev.tags, tag] }));
    setTagInput('');
  };

  const handleRemoveTag = (tag) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }));
  };

  const handleStepChange = (newStep) => {
    setCurrentStep(newStep);
    window.scrollTo(0, 0);
  };

  const showAlert = (message, variant = 'info') => {
    setAlert({ show: true, message, variant });
    setTimeout(
      () => setAlert({ show: false, message: '', variant: 'info' }),
      4000
    );
  };

  // ============================================================
  // VALIDACIÓN
  // ============================================================
  const validateStep = () => {
    switch (currentStep) {
      case 1:
        if (!formData.categorie) {
          showAlert('Veuillez sélectionner une catégorie', 'warning');
          return false;
        }
        if (!formData.subCategory) {
          showAlert('Veuillez sélectionner une sous-catégorie', 'warning');
          return false;
        }
        return true;
      case 2:
        if (!formData.title?.trim()) {
          showAlert('Veuillez entrer un titre', 'warning');
          return false;
        }
        if (!formData.description?.trim()) {
          showAlert('Veuillez entrer une description', 'warning');
          return false;
        }
        if (!formData.price || parseFloat(formData.price) <= 0) {
          showAlert('Veuillez entrer un prix valide', 'warning');
          return false;
        }
        return true;
      case 3:
        return true;
      case 4:
        if (images.length === 0) {
          showAlert('Veuillez ajouter au moins une image', 'warning');
          return false;
        }
        return true;
      default:
        return true;
    }
  };

  // ============================================================
  // SUBMIT
  // ============================================================
  const handleSubmit = async () => {
    if (!validateStep()) return;

    if (!auth?.token) {
      showAlert('Veuillez vous reconnecter', 'danger');
      return;
    }

    setIsSubmitting(true);

    try {
      const productContent = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price) || 0,
        oldPrice: parseFloat(formData.oldPrice) || 0,
        stock: parseInt(formData.stock) || 0,
        unite: formData.unite || 'unité',
        minOrder: parseInt(formData.minOrder) || 1,
        reference: formData.reference?.trim() || '',
        tags: formData.tags || [],
        etat: formData.etat || 'neuf',
        categorie: formData.categorie,
        subCategory: formData.subCategory,
        articleType: formData.articleType || '',
        categorySpecificData: specificData,
      };

      if (isEdit && productId) {
        await dispatch(
          updateBoutiqueProduct({
            boutiqueId,
            productId,
            productData: productContent,
            images,
            auth,
            socket,
          })
        );
      } else {
        await dispatch(
          createBoutiqueProduct({
            boutiqueId,
            productData: productContent,
            images,
            auth,
            socket,
          })
        );
      }

      setTimeout(() => history.push(`/boutique/${boutiqueId}`), 1500);
    } catch (err) {
      showAlert(
        err.response?.data?.message || err.message || "Erreur lors de l'opération",
        'danger'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================================
  // STEP INDICATOR
  // ============================================================
  const renderStepIndicator = () => (
    <div className="mb-5">
      <div className="d-flex justify-content-between">
        {[
          { step: 1, label: 'Catégorie', icon: <FaTag /> },
          { step: 2, label: 'Détails', icon: <FaClipboardList /> },
          { step: 3, label: 'Caractéristiques', icon: <FaInfoCircle /> },
          { step: 4, label: 'Photos', icon: <FaImage /> },
        ].map((item) => {
          const isActive = currentStep === item.step;
          const isCompleted = currentStep > item.step;
          return (
            <div
              key={item.step}
              className="text-center flex-fill"
              onClick={() => isCompleted && handleStepChange(item.step)}
              style={{ cursor: isCompleted ? 'pointer' : 'default' }}
            >
              <div
                className={`mx-auto mb-2 d-flex align-items-center justify-content-center rounded-circle fw-bold ${
                  isActive ? 'bg-primary text-white' : isCompleted ? 'bg-success text-white' : 'bg-light text-muted border'
                }`}
                style={{ width: '48px', height: '48px', transition: 'all .2s' }}
              >
                {isCompleted ? <FaCheckCircle /> : item.icon}
              </div>
              <small className={`d-block ${isActive ? 'fw-bold text-primary' : isCompleted ? 'text-success' : 'text-muted'}`}>
                {item.label}
              </small>
            </div>
          );
        })}
      </div>
      <div className="progress mt-3" style={{ height: '6px', borderRadius: '3px' }}>
        <div
          className="progress-bar bg-primary"
          role="progressbar"
          style={{ width: `${formProgress}%` }}
          aria-valuenow={formProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );

  // ============================================================
  // STEP 1: CATEGORÍA
  // ============================================================
  const renderStep1Category = () => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="text-center mb-4">
        <h5 className="fw-bold">Choisissez la catégorie de votre produit</h5>
        <p className="text-muted small mb-0">
          La catégorie détermine où votre produit sera affiché
        </p>
      </div>

      <BoutiqueCategoryDisplay
        categoryData={{
          categorie: formData.categorie,
          subCategory: formData.subCategory,
          articleType: formData.articleType,
        }}
        boutiqueInfo={currentBoutique}
      />

      {articleTypes.length > 0 && (
        <div className="mt-4">
          <label className="form-label fw-bold">
            <FaStar className="me-2 text-warning" />
            Type d'article
          </label>
          <div className="d-flex flex-wrap gap-2">
            {articleTypes.map((type) => (
              <button
                key={type.value}
                type="button"
                className={`btn rounded-pill px-4 ${
                  formData.articleType === type.value ? 'btn-primary' : 'btn-outline-secondary'
                }`}
                onClick={() => setFormData((prev) => ({ ...prev, articleType: type.value }))}
              >
                {type.icon && <span className="me-1">{type.icon}</span>}
                {type.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );

  // ============================================================
  // STEP 2: DÉTAILS DU PRODUIT
  // ============================================================
  const renderStep2Details = () => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="text-center mb-4">
        <h5 className="fw-bold">Détails du produit</h5>
        <p className="text-muted small mb-0">Décrivez votre produit de manière précise</p>
      </div>

      {/* TITRE */}
      <div className="mb-4">
        <label className="form-label fw-bold">
          <FaBox className="me-2 text-primary" />
          Titre du produit *
        </label>
        <input
          type="text"
          name="title"
          value={formData.title}
          onChange={handleInputChange}
          placeholder="Ex: iPhone 14 Pro Max 256GB"
          className="form-control py-2"
        />
        <small className="text-muted">Un titre clair attire plus d'acheteurs</small>
      </div>

      {/* DESCRIPTION */}
      <div className="mb-4">
        <label className="form-label fw-bold">Description *</label>
        <textarea
          rows={6}
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          placeholder="Décrivez votre produit en détail : caractéristiques, état, accessoires inclus..."
          className="form-control py-2"
        />
      </div>

      {/* PRICE + OLDPRICE + STOCK */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <label className="form-label fw-bold">
            <FaCreditCard className="me-2 text-success" />
            Prix (DA) *
          </label>
          <input
            type="number"
            name="price"
            value={formData.price}
            onChange={handleInputChange}
            placeholder="0"
            min="0"
            className="form-control py-2"
          />
        </div>
        <div className="col-md-4">
          <label className="form-label fw-bold">
            <FaPercent className="me-2 text-danger" />
            Ancien prix (DA)
          </label>
          <input
            type="number"
            name="oldPrice"
            value={formData.oldPrice}
            onChange={handleInputChange}
            placeholder="Optionnel"
            min="0"
            className="form-control py-2"
          />
          <small className="text-muted">Pour afficher une promo</small>
        </div>
        <div className="col-md-4">
          <label className="form-label fw-bold">
            <FaTruck className="me-2 text-info" />
            Stock *
          </label>
          <input
            type="number"
            name="stock"
            value={formData.stock}
            onChange={handleInputChange}
            min="0"
            className="form-control py-2"
          />
        </div>
      </div>

      {/* UNITE + MINORDER + REFERENCE */}
      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <label className="form-label fw-bold">
            <FaClipboardList className="me-2 text-primary" />
            Unité de vente
          </label>
          <select
            name="unite"
            value={formData.unite}
            onChange={handleInputChange}
            className="form-select py-2"
          >
            {UNITES.map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>
        </div>
        <div className="col-md-4">
          <label className="form-label fw-bold">
            <FaLayerGroup className="me-2 text-warning" />
            Commande minimum
          </label>
          <input
            type="number"
            name="minOrder"
            value={formData.minOrder}
            onChange={handleInputChange}
            min="1"
            className="form-control py-2"
          />
          <small className="text-muted">Quantité min. à commander</small>
        </div>
        <div className="col-md-4">
          <label className="form-label fw-bold">
            <FaBarcode className="me-2 text-secondary" />
            Référence
          </label>
          <input
            type="text"
            name="reference"
            value={formData.reference}
            onChange={handleInputChange}
            placeholder="SKU / Code interne"
            className="form-control py-2"
          />
        </div>
      </div>

      {/* TAGS */}
      <div className="mb-4">
        <label className="form-label fw-bold">
          <FaHashtag className="me-2 text-info" />
          Tags (mots-clés)
        </label>
        <div className="input-group">
          <input
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddTag();
              }
            }}
            placeholder="Ex: nike, running, promo..."
            className="form-control py-2"
          />
          <button type="button" className="btn btn-outline-primary" onClick={handleAddTag}>
            Ajouter
          </button>
        </div>
        <small className="text-muted d-block mb-2">Appuyez sur Entrée ou cliquez sur Ajouter</small>
        {formData.tags.length > 0 && (
          <div className="d-flex flex-wrap gap-2">
            {formData.tags.map((tag) => (
              <span key={tag} className="badge bg-primary d-flex align-items-center gap-2 px-3 py-2">
                #{tag}
                <button
                  type="button"
                  className="btn btn-sm text-white p-0"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Supprimer ${tag}`}
                >
                  <FaTimes size={10} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* ETAT */}
      <div className="mb-2">
        <label className="form-label fw-bold">État du produit *</label>
        <div className="row g-2">
          {ETAT_OPTIONS.map((option) => (
            <div key={option.value} className="col-md-6 col-lg-3">
              <div
                className="p-3 rounded-3 h-100"
                onClick={() => setFormData((prev) => ({ ...prev, etat: option.value }))}
                style={{
                  border:
                    formData.etat === option.value
                      ? `2px solid ${option.color}`
                      : '1px solid #e9ecef',
                  backgroundColor:
                    formData.etat === option.value ? `${option.color}10` : 'white',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease',
                }}
              >
                <div className="d-flex align-items-start">
                  <span style={{ fontSize: '1.5rem', marginRight: '10px' }}>
                    {option.icon}
                  </span>
                  <div className="flex-grow-1">
                    <div className="fw-bold" style={{ color: option.color }}>
                      {option.label}
                    </div>
                    <small className="text-muted d-block">{option.description}</small>
                  </div>
                  {formData.etat === option.value && (
                    <FaCheckCircle style={{ color: option.color }} />
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );

  // ============================================================
  // STEP 3: CARACTÉRISTIQUES
  // ============================================================
  const renderStep3Specific = () => (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
      <div className="text-center mb-4">
        <h5 className="fw-bold">Caractéristiques spécifiques</h5>
        <p className="text-muted small mb-0">Informations supplémentaires selon la catégorie</p>
      </div>

      {dynamicFields.length > 0 ? (
        dynamicFields.map((field, index) => (
          <div key={index} className="mb-4">
            <label className="form-label fw-bold">{field.label}</label>
            {field.type === 'select' ? (
              <select
                name={field.name}
                value={specificData[field.name] || ''}
                onChange={handleSpecificFieldChange}
                className="form-select py-2"
              >
                <option value="">Sélectionnez...</option>
                {field.options?.map((opt, i) => (
                  <option key={i} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : field.type === 'textarea' ? (
              <textarea
                rows={3}
                name={field.name}
                value={specificData[field.name] || ''}
                onChange={handleSpecificFieldChange}
                placeholder={field.placeholder || ''}
                className="form-control"
              />
            ) : (
              <input
                type={field.type || 'text'}
                name={field.name}
                value={specificData[field.name] || ''}
                onChange={handleSpecificFieldChange}
                placeholder={field.placeholder || ''}
                className="form-control"
              />
            )}
            {field.description && (
              <small className="text-muted">{field.description}</small>
            )}
          </div>
        ))
      ) : (
        <div className="text-center py-5 text-muted">
          <FaInfoCircle size={40} className="mb-3 opacity-50" />
          <p className="mb-1">Aucune caractéristique spécifique pour cette catégorie</p>
          <small>Vous pouvez passer à l'étape suivante</small>
        </div>
      )}
    </motion.div>
  );

  // ============================================================
  // STEP 4: PHOTOS
  // ============================================================
  const renderStep4Images = () => (
    <ImagesStep
      images={images}
      setImages={setImages}
      onComplete={handleSubmit}
      onBack={() => handleStepChange(3)}
      isEdit={isEdit}
      isSubmitting={isSubmitting}
    />
  );

  // ============================================================
  // LOADING / ERROR
  // ============================================================
  if (loading || categoryLoading) {
    return (
      <div className="container text-center py-5">
        <span className="spinner-border text-primary" role="status" />
        <p className="mt-3 text-muted">Chargement...</p>
      </div>
    );
  }

  if (!currentBoutique && !loading) {
    return (
      <div className="container py-5">
        <div className="alert alert-danger">
          <h5 className="alert-heading">Boutique non trouvée</h5>
          <p>La boutique que vous recherchez n'existe pas.</p>
          <button type="button" className="btn btn-danger" onClick={() => history.goBack()}>
            Retour
          </button>
        </div>
      </div>
    );
  }

  const stepContent = {
    1: renderStep1Category(),
    2: renderStep2Details(),
    3: renderStep3Specific(),
    4: renderStep4Images(),
  };

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="container py-4" style={{ maxWidth: '900px' }}>
      {/* HEADER */}
      <div className="d-flex align-items-center justify-content-between mb-4 flex-wrap gap-3">
        <div className="d-flex align-items-center">
          <button
            type="button"
            className="btn btn-link p-0 me-3 text-dark"
            onClick={() => history.goBack()}
            aria-label="Retour"
          >
            <FaArrowLeft size={20} />
          </button>
          <div>
            <h4 className="mb-1 fw-bold">
              {isEdit ? (
                <>
                  <FaCheckCircle className="me-2 text-primary" />
                  Modifier le produit
                </>
              ) : (
                <>Ajouter un produit</>
              )}
            </h4>
            <div className="d-flex align-items-center text-muted small">
              <FaStore className="me-1" />
              <span>{currentBoutique?.nom_boutique || 'Boutique'}</span>
              <span className="badge bg-secondary ms-2">
                {currentBoutique?.plan === 'gratuit' ? 'Plan Gratuit' : 'Plan Premium'}
              </span>
            </div>
          </div>
        </div>
        {formProgress === 100 && (
          <span className="badge bg-success p-2">
            <FaCheckCircle className="me-1" /> Formulaire complet
          </span>
        )}
      </div>

      {/* ALERT */}
      <AnimatePresence>
        {alert.show && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mb-4"
          >
            <div className={`alert alert-${alert.variant} alert-dismissible fade show`} role="alert">
              {alert.message}
              <button
                type="button"
                className="btn-close"
                onClick={() => setAlert({ ...alert, show: false })}
                aria-label="Close"
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* STEP INDICATOR */}
      {renderStepIndicator()}

      {/* CONTENIDO DEL STEP */}
      <div className="card border-0 shadow-sm">
        <div className="card-body p-4">
          <AnimatePresence mode="wait">{stepContent[currentStep]}</AnimatePresence>
        </div>
      </div>

      {/* BOTONES */}
      <div className="mt-4">
        <div className="row g-2">
          <div className="col-6">
            <button
              type="button"
              className="btn btn-outline-secondary btn-lg w-100 py-3 rounded-pill"
              onClick={() => handleStepChange(currentStep - 1)}
              disabled={currentStep === 1 || isSubmitting}
            >
              ← Retour
            </button>
          </div>
          <div className="col-6">
            {currentStep < TOTAL_STEPS ? (
              <button
                type="button"
                className="btn btn-primary btn-lg w-100 py-3 rounded-pill"
                onClick={() => {
                  if (validateStep()) handleStepChange(currentStep + 1);
                }}
              >
                Suivant →
              </button>
            ) : (
              <button
                type="button"
                className={`btn btn-lg w-100 py-3 rounded-pill ${isEdit ? 'btn-warning' : 'btn-success'}`}
                onClick={handleSubmit}
                disabled={isSubmitting || images.length === 0}
              >
                {isSubmitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" role="status" />
                    {isEdit ? 'Mise à jour...' : 'Publication...'}
                  </>
                ) : (
                  <>
                    {isEdit ? 'Mettre à jour' : 'Publier dans la boutique'}
                    <FaCheckCircle className="ms-2" />
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateBoutiqueProductPage;