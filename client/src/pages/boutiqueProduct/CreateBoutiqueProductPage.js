import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useHistory, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  FaStore,
  FaArrowLeft,
  FaCheckCircle,
  FaTimes,
} from 'react-icons/fa';

import { getBoutique } from '../../redux/actions/boutiqueAction';
import {
  createBoutiqueProduct,
  updateBoutiqueProduct,
} from '../../redux/actions/boutiqueProductAction';
import { getCategoryTree } from '../../redux/actions/categoryAction';

import BoutiqueCategoryDisplay from './BoutiqueCategoryDisplay';
import ImagesStep from './ImagesStep';

const ETAT_OPTIONS = [
  { value: 'neuf', label: 'Neuf' },
  { value: 'comme-neuf', label: 'Comme neuf' },
  { value: 'bon-etat', label: 'Bon état' },
  { value: 'correct', label: 'Correct' },
];

const UNITES = [
  'unité', 'kg', 'g', 'litre', 'ml', 'paquet', 'boîte', 'carton',
  'm', 'm²', 'm³', 'pièce', 'lot', 'palette',
];

const STEPS = [
  { step: 1, label: 'Catégorie' },
  { step: 2, label: 'Information' },
  { step: 3, label: 'Spécificités' },
  { step: 4, label: 'Photos' },
];

const TOTAL_STEPS = STEPS.length;

const CreateBoutiqueProductPage = () => {
  const { boutiqueId, productId } = useParams();
  const history = useHistory();
  const location = useLocation();
  const dispatch = useDispatch();

  const auth = useSelector((state) => state.auth);
  const socket = useSelector((state) => state.socket);
  const currentBoutique = useSelector((state) => state.boutique?.currentBoutique);
  const loading = useSelector((state) => state.boutique?.loading);
  const categoryTree = useSelector((state) => state.category?.categoryTree);
  const categoryLoading = useSelector((state) => state.category?.loading);

  const isEdit = location.state?.isEdit === true || !!productId;
  const productToEdit = location.state?.productData || location.state?.postData || null;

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
  const [alert, setAlert] = useState({ show: false, message: '', variant: 'warning' });
  const [dynamicFields, setDynamicFields] = useState([]);
  const [articleTypes, setArticleTypes] = useState([]);

  const showAlert = useCallback((message, variant = 'warning') => {
    setAlert({ show: true, message, variant });
    setTimeout(() => {
      setAlert((prev) => ({ ...prev, show: false }));
    }, 3500);
  }, []);

  useEffect(() => {
    if (boutiqueId) dispatch(getBoutique(boutiqueId));
    dispatch(getCategoryTree());
  }, [dispatch, boutiqueId]);

  useEffect(() => {
    if (isEdit && productToEdit) {
      setFormData({
        title: productToEdit.title || '',
        description: productToEdit.description || '',
        price: productToEdit.price || '',
        oldPrice: productToEdit.oldPrice || '',
        stock: productToEdit.stock ?? 1,
        unite: productToEdit.unite || 'unité',
        minOrder: productToEdit.minOrder ?? 1,
        reference: productToEdit.reference || '',
        tags: Array.isArray(productToEdit.tags) ? productToEdit.tags : [],
        etat: productToEdit.etat || 'neuf',
        categorie: productToEdit.categorie || '',
        subCategory: productToEdit.subCategory || '',
        articleType: productToEdit.articleType || '',
      });

      setSpecificData(productToEdit.categorySpecificData || {});

      if (productToEdit.images?.length > 0) {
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

  useEffect(() => {
    if (currentBoutique && !isEdit && !formData.categorie) {
      setFormData((prev) => ({
        ...prev,
        categorie: currentBoutique.categorie || '',
        subCategory: currentBoutique.subCategory || '',
        articleType: currentBoutique.articleType || '',
      }));
    }
  }, [currentBoutique, isEdit, formData.categorie]);

  const loadDynamicFieldsForArticle = useCallback(
    (articleSlug) => {
      if (!categoryTree?.length) return [];
      for (const cat of categoryTree) {
        if (!cat.children) continue;
        for (const sub of cat.children) {
          if (!sub.children) continue;
          for (const article of sub.children) {
            if (article.slug === articleSlug || article.name === articleSlug) {
              return article.fields || [];
            }
          }
        }
      }
      return [];
    },
    [categoryTree]
  );

  useEffect(() => {
    if (formData.articleType) {
      setDynamicFields(loadDynamicFieldsForArticle(formData.articleType));
    } else {
      setDynamicFields([]);
    }
  }, [formData.articleType, loadDynamicFieldsForArticle]);

  useEffect(() => {
    if (!formData.subCategory || !categoryTree) {
      setArticleTypes([]);
      return;
    }
    for (const cat of categoryTree) {
      if (!cat.children) continue;
      for (const sub of cat.children) {
        if (sub.slug === formData.subCategory || sub.name === formData.subCategory) {
          setArticleTypes(
            sub.children?.map((child) => ({
              value: child.slug,
              label: child.name,
              icon: child.icon,
            })) || []
          );
          return;
        }
      }
    }
    setArticleTypes([]);
  }, [formData.subCategory, categoryTree]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSpecificFieldChange = (e) => {
    const { name, value } = e.target;
    setSpecificData((prev) => ({ ...prev, [name]: value }));
  };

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

  const goToStep = (step) => {
    setCurrentStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validateStep = () => {
    if (currentStep === 1) {
      if (!formData.categorie || !formData.subCategory) {
        showAlert('Choisissez une catégorie et une sous-catégorie.');
        return false;
      }
    }
    if (currentStep === 2) {
      if (!formData.title.trim()) {
        showAlert('Entrez un titre.');
        return false;
      }
      if (!formData.description.trim()) {
        showAlert('Entrez une description.');
        return false;
      }
      if (!formData.price || parseFloat(formData.price) <= 0) {
        showAlert('Entrez un prix supérieur à 0.');
        return false;
      }
    }
    if (currentStep === 4 && images.length === 0) {
      showAlert('Ajoutez au moins une photo.');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateStep()) return;

    if (!auth?.token) {
      showAlert('Session expirée, reconnectez-vous.', 'danger');
      return;
    }

    setIsSubmitting(true);
    try {
      const productContent = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price) || 0,
        oldPrice: parseFloat(formData.oldPrice) || 0,
        stock: parseInt(formData.stock, 10) || 0,
        unite: formData.unite || 'unité',
        minOrder: parseInt(formData.minOrder, 10) || 1,
        reference: formData.reference.trim(),
        tags: formData.tags,
        etat: formData.etat,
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

      setTimeout(() => history.push(`/boutique/${boutiqueId}`), 1000);
    } catch (err) {
      showAlert(
        err.response?.data?.message || err.message || 'Erreur lors de la sauvegarde.',
        'danger'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading || categoryLoading) {
    return (
      <div className="container text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Chargement...</span>
        </div>
      </div>
    );
  }

  if (!currentBoutique) {
    return (
      <div className="container py-5" style={{ maxWidth: '640px' }}>
        <div className="alert alert-danger" role="alert">
          <h5 className="alert-heading">Boutique introuvable</h5>
          <button
            type="button"
            className="btn btn-outline-danger btn-sm mt-2"
            onClick={() => history.goBack()}
          >
            Retour
          </button>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round((currentStep / TOTAL_STEPS) * 100);

  return (
    <div className="container py-3 py-md-4" style={{ maxWidth: '820px' }}>
      {/* ENCABEZADO SIMPLE */}
      <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <button
            type="button"
            className="btn btn-light btn-sm rounded-circle p-2 flex-shrink-0"
            onClick={() => history.goBack()}
            aria-label="Retour"
          >
            <FaArrowLeft />
          </button>
          <div className="min-w-0">
            <h5 className="mb-0 fw-bold text-truncate">
              {isEdit ? 'Modifier le produit' : 'Nouveau produit'}
            </h5>
            <div className="d-flex align-items-center gap-2 text-muted small text-truncate">
              <FaStore className="flex-shrink-0" />
              <span className="text-truncate">{currentBoutique.nom_boutique}</span>
              <span className="badge text-bg-secondary">
                {currentBoutique.plan === 'gratuit' ? 'Gratuit' : 'Premium'}
              </span>
            </div>
          </div>
        </div>
        <span className="badge text-bg-light text-dark border flex-shrink-0">
          Étape {currentStep}/{TOTAL_STEPS}
        </span>
      </div>

      {/* BARRA DE PROGRESO */}
      <div className="mb-4">
        <div className="d-flex justify-content-between gap-1 mb-2">
          {STEPS.map((item) => {
            const active = currentStep === item.step;
            const done = currentStep > item.step;
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => done && goToStep(item.step)}
                disabled={!done && !active}
                className={`btn btn-sm flex-fill rounded-pill fw-semibold ${
                  active
                    ? 'btn-primary'
                    : done
                    ? 'btn-outline-success'
                    : 'btn-light text-muted border-0'
                }`}
              >
                {done && <FaCheckCircle className="me-1" size={12} />}
                {item.step}. {item.label}
              </button>
            );
          })}
        </div>
        <div className="progress" style={{ height: '5px' }}>
          <div
            className="progress-bar bg-primary"
            role="progressbar"
            style={{ width: `${progressPercent}%` }}
            aria-valuenow={progressPercent}
            aria-valuemin="0"
            aria-valuemax="100"
          />
        </div>
      </div>

      {/* ALERTA */}
      {alert.show && (
        <div className={`alert alert-${alert.variant} alert-dismissible fade show py-2`} role="alert">
          <span className="small">{alert.message}</span>
          <button
            type="button"
            className="btn-close btn-sm"
            onClick={() => setAlert((prev) => ({ ...prev, show: false }))}
            aria-label="Fermer"
          />
        </div>
      )}

      {/* CONTENIDO DEL PASO */}
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body p-3 p-md-4">
          {currentStep === 1 && (
            <div>
              <h6 className="fw-bold mb-3">Catégorie</h6>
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
                  <label className="form-label fw-semibold">Type d'article</label>
                  <div className="d-flex flex-wrap gap-2">
                    {articleTypes.map((type) => (
                      <button
                        key={type.value}
                        type="button"
                        className={`btn btn-sm rounded-pill px-3 ${
                          formData.articleType === type.value
                            ? 'btn-primary'
                            : 'btn-outline-secondary'
                        }`}
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, articleType: type.value }))
                        }
                      >
                        {type.icon && <span className="me-1">{type.icon}</span>}
                        {type.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStep === 2 && (
            <div className="row g-3">
              <div className="col-12">
                <label className="form-label fw-semibold">Titre *</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleInputChange}
                  placeholder="Ex: iPhone 14 Pro Max 256 Go"
                  className="form-control"
                />
              </div>

              <div className="col-12">
                <label className="form-label fw-semibold">Description *</label>
                <textarea
                  rows={4}
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Détails essentiels du produit..."
                  className="form-control"
                />
              </div>

              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold">Prix (DA) *</label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  min="0"
                  placeholder="0"
                  className="form-control"
                />
              </div>

              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold">Ancien prix (DA)</label>
                <input
                  type="number"
                  name="oldPrice"
                  value={formData.oldPrice}
                  onChange={handleInputChange}
                  min="0"
                  placeholder="Optionnel"
                  className="form-control"
                />
              </div>

              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold">Stock *</label>
                <input
                  type="number"
                  name="stock"
                  value={formData.stock}
                  onChange={handleInputChange}
                  min="0"
                  className="form-control"
                />
              </div>

              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold">Unité</label>
                <select
                  name="unite"
                  value={formData.unite}
                  onChange={handleInputChange}
                  className="form-select"
                >
                  {UNITES.map((u) => (
                    <option key={u} value={u}>
                      {u}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold">Commande min.</label>
                <input
                  type="number"
                  name="minOrder"
                  value={formData.minOrder}
                  onChange={handleInputChange}
                  min="1"
                  className="form-control"
                />
              </div>

              <div className="col-6 col-md-4">
                <label className="form-label fw-semibold">État *</label>
                <select
                  name="etat"
                  value={formData.etat}
                  onChange={handleInputChange}
                  className="form-select"
                >
                  {ETAT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-12 col-md-5">
                <label className="form-label fw-semibold">Référence / SKU</label>
                <input
                  type="text"
                  name="reference"
                  value={formData.reference}
                  onChange={handleInputChange}
                  placeholder="Optionnel"
                  className="form-control"
                />
              </div>

              <div className="col-12 col-md-7">
                <label className="form-label fw-semibold">Tags</label>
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
                    placeholder="Ajouter un mot-clé"
                    className="form-control"
                  />
                  <button
                    type="button"
                    className="btn btn-outline-primary"
                    onClick={handleAddTag}
                  >
                    Ajouter
                  </button>
                </div>
                {formData.tags.length > 0 && (
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    {formData.tags.map((tag) => (
                      <span
                        key={tag}
                        className="badge text-bg-primary d-inline-flex align-items-center gap-1 px-2 py-1"
                      >
                        #{tag}
                        <button
                          type="button"
                          className="btn btn-sm text-white p-0 border-0"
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
            </div>
          )}

          {currentStep === 3 && (
            <div>
              <h6 className="fw-bold mb-3">Spécificités</h6>
              {dynamicFields.length > 0 ? (
                <div className="row g-3">
                  {dynamicFields.map((field, index) => (
                    <div key={field.name || index} className="col-12 col-md-6">
                      <label className="form-label fw-semibold">{field.label}</label>
                      {field.type === 'select' ? (
                        <select
                          name={field.name}
                          value={specificData[field.name] || ''}
                          onChange={handleSpecificFieldChange}
                          className="form-select"
                        >
                          <option value="">Choisir...</option>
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
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted mb-0 py-3">
                  Aucun champ supplémentaire pour cette catégorie. Passez aux photos.
                </p>
              )}
            </div>
          )}

          {currentStep === 4 && (
            <ImagesStep
              images={images}
              setImages={setImages}
              onComplete={handleSubmit}
              onBack={() => goToStep(3)}
              isEdit={isEdit}
              isSubmitting={isSubmitting}
            />
          )}
        </div>
      </div>

      {/* NAVEGACIÓN INFERIOR */}
      <div className="d-flex justify-content-between gap-2 mt-3">
        <button
          type="button"
          className="btn btn-outline-secondary rounded-pill px-4"
          onClick={() => goToStep(currentStep - 1)}
          disabled={currentStep === 1 || isSubmitting}
        >
          Précédent
        </button>

        {currentStep < TOTAL_STEPS ? (
          <button
            type="button"
            className="btn btn-primary rounded-pill px-4"
            onClick={() => {
              if (validateStep()) goToStep(currentStep + 1);
            }}
          >
            Suivant
          </button>
        ) : (
          <button
            type="button"
            className={`btn rounded-pill px-4 ${isEdit ? 'btn-warning' : 'btn-success'}`}
            onClick={handleSubmit}
            disabled={isSubmitting || images.length === 0}
          >
            {isSubmitting ? (
              <>
                <span
                  className="spinner-border spinner-border-sm me-2"
                  role="status"
                  aria-hidden="true"
                />
                Envoi...
              </>
            ) : isEdit ? (
              'Mettre à jour'
            ) : (
              'Publier le produit'
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default CreateBoutiqueProductPage;