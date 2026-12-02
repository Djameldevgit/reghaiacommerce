// 📂 pages/CreateBoutiqueWizard.jsx - VERSIÓN BOOTSTRAP 5 NATIVO
import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { ChromePicker } from 'react-color';
import ImageUploadBoutique from '../../components/boutique/ImageUploadBoutique';
import Planes from './Planes';
import { createBoutique, updateBoutique } from '../../redux/actions/boutiqueAction';

// Logo por defecto (coincide con el que asigna el backend para plan gratuito)
const DEFAULT_LOGO =
  'https://res.cloudinary.com/dfjipgj2o/image/upload/q_auto/f_auto/v1775747960/boutique_to7oea.jpg';

const CreateBoutiqueWizard = ({ onSuccess, isEdit = false, boutiqueData = null }) => {
  const dispatch = useDispatch();
  const history = useHistory();
  const { auth, socket, alert } = useSelector((state) => state);

  const [currentStep, setCurrentStep] = useState(1);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [transactionId] = useState('BTR-' + Date.now().toString().slice(-6));
  const [showColorPicker, setShowColorPicker] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [isFreePlan, setIsFreePlan] = useState(true);
  const [planConfirmed, setPlanConfirmed] = useState(false);

  const [formData, setFormData] = useState({
    _id: null,
    nom_boutique: '',
    domaine_boutique: '',
    slogan_boutique: '',
    description_boutique: '',
    date_debut: new Date().toISOString().split('T')[0],
    categorie: '',
    subCategory: '',
    plan: 'gratuit',
    duree: '1',
    proprietaire: {
      nom: auth?.user?.name || '',
      email: auth?.user?.email || '',
      telephone: auth?.user?.mobile || '',
      wilaya: '',
      adresse: '',
    },
    user: auth?.user?._id || null,
    reseaux_sociaux: {
      facebook: '',
      instagram: '',
      tiktok: '',
      whatsapp: '',
      website: '',
    },
    couleur_theme: '#2563eb',
    montant_initial: 0,
    mois_offerts: 0,
    montant_ttc: 0,
    methode_paiement: '',
    client_nom: auth?.user?.name || '',
    client_telephone: auth?.user?.mobile || '',
    accepte_conditions: false,
  });

  const [images, setImages] = useState([]);

  const colorPalette = [
    '#2563eb', '#dc2626', '#16a34a', '#9333ea', '#f59e0b',
    '#ec4899', '#06b6d4', '#6b7280', '#8b5cf6', '#10b981',
  ];

  const methodesPaiement = [
    { value: 'ccp', label: 'CCP', description: 'Compte de Chèque Postal' },
    { value: 'cib', label: 'CIB', description: 'Carte Interbancaire' },
    { value: 'edahabia', label: 'Edahabia', description: 'Carte Edahabia' },
    { value: 'baridimob', label: 'BaridiMob', description: 'Mobile Money' },
    { value: 'virement', label: 'Virement', description: 'Virement bancaire' },
  ];

  // ============================================================
  // IMÁGENES
  // ============================================================
  const handleChangeImages = (e) => {
    const files = Array.from(e.target.files);
    const validFiles = files.filter((file) => {
      const isValidSize = file.size <= 5 * 1024 * 1024;
      const isValidType = file.type.startsWith('image/');
      if (!isValidSize) setError('Image trop volumineuse (max 5MB)');
      if (!isValidType) setError('Format non supporté');
      return isValidSize && isValidType;
    });

    if (validFiles.length > 0) {
      const newImages = validFiles.map((file) => ({
        url: URL.createObjectURL(file),
        name: file.name,
        file: file,
        isExisting: false,
      }));
      setImages((prev) => [...prev, ...newImages]);
      setSuccess(`${validFiles.length} image(s) ajoutée(s)`);
      setTimeout(() => setSuccess(''), 2000);
    }
  };

  const deleteImages = (index) => {
    if (images[index]?.url?.startsWith('blob:')) {
      URL.revokeObjectURL(images[index].url);
    }
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  // ✅ Cleanup con dependencia [images] para no revocar prematuramente
  useEffect(() => {
    return () => {
      images.forEach((img) => {
        if (img.url?.startsWith('blob:')) URL.revokeObjectURL(img.url);
      });
    };
  }, [images]);

  // ============================================================
  // FORM
  // ============================================================
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: type === 'checkbox' ? checked : value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: type === 'checkbox' ? checked : value,
      }));
    }

    // Auto-generar domaine desde nom_boutique
    if (name === 'nom_boutique' && !formData.domaine_boutique && !isEdit) {
      const domaine = value
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');
      const finalDomaine = domaine || 'boutique-' + Date.now().toString().slice(-4);
      setFormData((prev) => ({ ...prev, domaine_boutique: finalDomaine }));
    }
  };

  const handleColorChange = (color) => {
    setFormData((prev) => ({ ...prev, couleur_theme: color.hex }));
  };

  const handlePlanSelect = (planData) => {
    setSelectedPlan(planData);
    setIsFreePlan(planData.isFree);
    setPlanConfirmed(true);

    setFormData((prev) => ({
      ...prev,
      categorie: planData.categorie,
      subCategory: planData.subCategory,
      plan: planData.plan,
      duree: planData.duree,
      montant_initial: planData.montant || 0,
      montant_ttc: planData.montant || 0,
    }));
  };

  // ============================================================
  // VALIDACIÓN
  // ============================================================
  const validateStep = (step) => {
    switch (step) {
      case 1:
        return planConfirmed;
      case 2:
        return (
          formData.nom_boutique?.trim() !== '' &&
          formData.description_boutique?.trim() !== ''
        );
      case 3:
        if (!isFreePlan) {
          return (
            formData.methode_paiement !== '' &&
            formData.accepte_conditions === true &&
            formData.client_telephone?.trim() !== ''
          );
        }
        return true;
      default:
        return false;
    }
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => prev + 1);
      setError('');
    } else {
      let message = '';
      switch (currentStep) {
        case 1:
          message = 'Veuillez sélectionner et confirmer votre formule';
          break;
        case 2:
          if (!formData.nom_boutique) message = 'Nom de la boutique requis';
          else if (!formData.description_boutique) message = 'Description requise';
          break;
        case 3:
          if (!formData.methode_paiement) message = 'Mode de paiement requis';
          else if (!formData.client_telephone) message = 'Téléphone requis';
          else if (!formData.accepte_conditions) message = 'Vous devez accepter les conditions';
          break;
      }
      setError(message || 'Veuillez remplir tous les champs');
    }
  };

  const prevStep = () => {
    setCurrentStep((prev) => prev - 1);
    setError('');
  };

  // ============================================================
  // SUBMIT
  // ============================================================
  const generateUniqueSlug = (base) => {
    const cleanBase = base
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
    const finalBase = cleanBase || 'boutique';
    const timestamp = Date.now().toString().slice(-6);
    return `${finalBase}-${timestamp}`;
  };

  const prepareSubmitData = () => {
    const generateSubCategory = (categorie) => {
      if (!categorie) return '';
      return (
        'boutique-' +
        categorie
          .toLowerCase()
          .replace(/[&]/g, 'et')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
      );
    };

    const baseSlug = formData.nom_boutique || 'boutique';
    const slug = generateUniqueSlug(baseSlug);
    const domaine_boutique = formData.domaine_boutique?.trim() || slug;
    const subCategory = generateSubCategory(formData.categorie);

    let userId = null;
    if (typeof formData.user === 'object' && formData.user?._id) {
      userId = formData.user._id;
    } else if (formData.user) {
      userId = formData.user;
    } else if (auth?.user?._id) {
      userId = auth.user._id;
    } else if (auth?.user?.id) {
      userId = auth.user.id;
    }

    if (!userId) {
      throw new Error('Utilisateur non identifié');
    }

    // ✅ Enviamos SOLO los campos del schema.
    // Los extra (montant_*, transaction_id, methode_paiement, etc.) se quedan
    // en el payload por compatibilidad con tu backend actual, que los ignora
    // silenciosamente. Si quieres quitarlos del todo, borra esas líneas.
    const submitData = {
      nom_boutique: formData.nom_boutique || '',
      categorie: formData.categorie || '',
      user: userId,
      domaine_boutique: domaine_boutique,
      slug: slug,
      slogan_boutique: formData.slogan_boutique || '',
      description_boutique: formData.description_boutique || '',
      date_debut: formData.date_debut || new Date().toISOString().split('T')[0],
      subCategory: subCategory,
      plan: formData.plan || 'gratuit',
      duree_abonnement:
        formData.duree === '1'
          ? '1mois'
          : formData.duree === '3'
          ? '3mois'
          : formData.duree === '6'
          ? '6mois'
          : '1an',
      date_fin: formData.date_expiration || null,
      proprietaire: {
        nom: formData.proprietaire?.nom || auth?.user?.name || '',
        email: formData.proprietaire?.email || auth?.user?.email || '',
        telephone: formData.proprietaire?.telephone || auth?.user?.mobile || '',
        wilaya: formData.proprietaire?.wilaya || '',
        adresse: formData.proprietaire?.adresse || '',
      },
      reseaux_sociaux: formData.reseaux_sociaux || {
        facebook: '',
        instagram: '',
        tiktok: '',
        whatsapp: '',
        website: '',
      },
      couleur_theme: formData.couleur_theme || '#2563eb',
      montant_initial: formData.montant_initial || 0,
      mois_offerts: formData.mois_offerts || 0,
      montant_ttc: formData.montant_ttc || 0,
      methode_paiement: formData.methode_paiement || '',
      transaction_id: transactionId,
      client_nom: formData.client_nom || auth?.user?.name || '',
      client_telephone: formData.client_telephone || auth?.user?.mobile || '',
    };

    return submitData;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.nom_boutique?.trim()) {
      setError('Le nom de la boutique est requis');
      return;
    }
    if (!formData.categorie) {
      setError('La catégorie est requise');
      return;
    }
    if (!auth?.user?._id && !formData.user) {
      setError('Utilisateur non identifié');
      return;
    }
    // Para pago, logo obligatorio
    if (!isFreePlan && images.length === 0) {
      setError('Au moins une image est requise pour votre boutique');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const submitData = prepareSubmitData();

      const result = await dispatch(
        createBoutique({
          boutiqueData: submitData,
          images: isFreePlan ? [] : images,
          auth,
          socket,
        })
      );

      setSuccess(result?.message || 'Boutique créée avec succès!');

      setTimeout(() => {
        if (onSuccess) onSuccess(result?.boutique);
        else history.push('/mes-boutiques');
      }, 2000);
    } catch (err) {
      console.error('❌ Error en submit:', err);
      setError(
        err.response?.data?.message || err.message || 'Erreur lors de la création'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================================
  // INIT EDIT MODE
  // ============================================================
  useEffect(() => {
    if (isEdit && boutiqueData) {
      const newFormData = {
        _id: boutiqueData._id || boutiqueData.id,
        nom_boutique: boutiqueData.nom_boutique || '',
        domaine_boutique: boutiqueData.domaine_boutique || '',
        slogan_boutique: boutiqueData.slogan_boutique || '',
        description_boutique: boutiqueData.description_boutique || '',
        date_debut:
          boutiqueData.date_debut?.split('T')[0] ||
          new Date().toISOString().split('T')[0],
        categorie: boutiqueData.categorie || '',
        subCategory: boutiqueData.subCategory || '',
        plan: boutiqueData.plan || 'gratuit',
        duree:
          boutiqueData.duree_abonnement === '1mois'
            ? '1'
            : boutiqueData.duree_abonnement === '3mois'
            ? '3'
            : boutiqueData.duree_abonnement === '6mois'
            ? '6'
            : '12',
        proprietaire: {
          nom: boutiqueData.proprietaire?.nom || auth?.user?.name || '',
          email: boutiqueData.proprietaire?.email || auth?.user?.email || '',
          telephone:
            boutiqueData.proprietaire?.telephone || auth?.user?.mobile || '',
          wilaya: boutiqueData.proprietaire?.wilaya || '',
          adresse: boutiqueData.proprietaire?.adresse || '',
        },
        user: boutiqueData.user?._id || boutiqueData.user || auth?.user?._id,
        reseaux_sociaux: {
          facebook: boutiqueData.reseaux_sociaux?.facebook || '',
          instagram: boutiqueData.reseaux_sociaux?.instagram || '',
          tiktok: boutiqueData.reseaux_sociaux?.tiktok || '',
          whatsapp: boutiqueData.reseaux_sociaux?.whatsapp || '',
          website: boutiqueData.reseaux_sociaux?.website || '',
        },
        couleur_theme: boutiqueData.couleur_theme || '#2563eb',
        montant_initial: boutiqueData.montant_initial || 0,
        mois_offerts: boutiqueData.mois_offerts || 0,
        montant_ttc: boutiqueData.montant_ttc || 0,
        methode_paiement: boutiqueData.methode_paiement || '',
        client_nom: boutiqueData.client_nom || auth?.user?.name || '',
        client_telephone:
          boutiqueData.client_telephone || auth?.user?.mobile || '',
        accepte_conditions: false,
      };

      setFormData(newFormData);
      setIsFreePlan(newFormData.plan === 'gratuit');
      setPlanConfirmed(true);
      setSelectedPlan({ plan: newFormData.plan, isFree: newFormData.plan === 'gratuit' });

      if (boutiqueData.images?.length > 0 && newFormData.plan !== 'gratuit') {
        setImages(
          boutiqueData.images.map((img, idx) => ({
            url: img.url,
            public_id: img.public_id || `existing_${idx}`,
            isExisting: true,
          }))
        );
      }
    }
  }, [isEdit, boutiqueData, auth]);

  // ✅ FIX: alert desde Redux (antes usaba window.alert)
  useEffect(() => {
    if (alert?.error) setError(alert.error);
    if (alert?.success) setSuccess(alert.success);
  }, [alert]);

  const totalSteps = isFreePlan ? 2 : 3;

  // ============================================================
  // RENDER
  // ============================================================
  return (
    <div className="create-boutique-wizard container py-4">
      {/* HEADER */}
      <div className="text-center mb-4">
        <h2 className="fw-bold">
          {isEdit ? '✏️ Modifier votre boutique' : '🏪 Créer votre boutique'}
        </h2>
        <p className="text-muted">
          {isEdit
            ? 'Mettez à jour vos informations'
            : 'Créez votre boutique en ligne en quelques étapes'}
        </p>
      </div>

      {/* PROGRESS */}
      <div className="mb-5">
        <div className="d-flex justify-content-between align-items-start mb-3">
          {[1, 2, ...(isFreePlan ? [] : [3])].map((step) => {
            const isActive = currentStep === step;
            const isCompleted = currentStep > step;
            return (
              <div key={step} className="text-center flex-fill">
                <div
                  className={`step-circle mx-auto d-flex align-items-center justify-content-center rounded-circle fw-bold ${
                    isActive
                      ? 'bg-primary text-white shadow'
                      : isCompleted
                      ? 'bg-success text-white'
                      : 'bg-light text-muted border'
                  }`}
                  style={{ width: '44px', height: '44px', transition: 'all .2s' }}
                >
                  {isCompleted ? '✓' : step === 1 ? '💎' : step === 2 ? '📝' : '💳'}
                </div>
                <small
                  className={`d-block mt-2 ${
                    isActive ? 'fw-bold text-primary' : 'text-muted'
                  }`}
                >
                  {step === 1 ? 'Formule' : step === 2 ? 'Informations' : 'Paiement'}
                </small>
              </div>
            );
          })}
        </div>

        <div className="progress" style={{ height: '4px' }}>
          <div
            className="progress-bar bg-primary"
            role="progressbar"
            style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            aria-valuenow={(currentStep / totalSteps) * 100}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
      </div>

      {/* BODY */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body p-4">
          {currentStep === 1 && (
            <Planes
              onSelect={handlePlanSelect}
              initialData={{
                categorie: formData.categorie,
                subCategory: formData.subCategory,
                plan: formData.plan,
                duree: formData.duree,
              }}
            />
          )}

          {currentStep === 2 && (
            <StepInformations
              formData={formData}
              handleInputChange={handleInputChange}
              isFreePlan={isFreePlan}
              images={images}
              handleChangeImages={handleChangeImages}
              deleteImages={deleteImages}
              colorPalette={colorPalette}
              handleColorChange={handleColorChange}
              showColorPicker={showColorPicker}
              setShowColorPicker={setShowColorPicker}
              defaultLogo={DEFAULT_LOGO}
            />
          )}

          {currentStep === 3 && !isFreePlan && (
            <StepPaiement
              formData={formData}
              methodesPaiement={methodesPaiement}
              handleInputChange={handleInputChange}
              transactionId={transactionId}
              selectedPlan={selectedPlan}
            />
          )}
        </div>
      </div>

      {/* ALERTS */}
      {error && (
        <div className="alert alert-danger alert-dismissible fade show" role="alert">
          <i className="fas fa-exclamation-circle me-2"></i>
          {error}
          <button
            type="button"
            className="btn-close"
            onClick={() => setError('')}
            aria-label="Close"
          ></button>
        </div>
      )}

      {success && (
        <div className="alert alert-success alert-dismissible fade show" role="alert">
          <i className="fas fa-check-circle me-2"></i>
          {success}
          <button
            type="button"
            className="btn-close"
            onClick={() => setSuccess('')}
            aria-label="Close"
          ></button>
        </div>
      )}

      {/* ACTIONS */}
      <div className="d-flex justify-content-between gap-2">
        {currentStep > 1 ? (
          <button
            type="button"
            className="btn btn-outline-secondary btn-lg px-4"
            onClick={prevStep}
            disabled={isSubmitting}
          >
            <i className="fas fa-arrow-left me-2"></i> Retour
          </button>
        ) : (
          <div />
        )}

        {currentStep < totalSteps ? (
          <button
            type="button"
            className="btn btn-primary btn-lg px-4 ms-auto"
            onClick={nextStep}
            disabled={isSubmitting || !validateStep(currentStep)}
          >
            Suivant <i className="fas fa-arrow-right ms-2"></i>
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-success btn-lg px-4 ms-auto"
            onClick={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="spinner-border spinner-border-sm me-2" role="status" />
                Création...
              </>
            ) : (
              <>
                <i className="fas fa-check-circle me-2"></i>
                {isFreePlan
                  ? 'Créer ma boutique gratuite'
                  : isEdit
                  ? 'Mettre à jour'
                  : 'Confirmer et payer'}
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

// ============================================================
// STEP 2: INFORMATIONS
// ============================================================
const StepInformations = ({
  formData,
  handleInputChange,
  isFreePlan,
  images,
  handleChangeImages,
  deleteImages,
  colorPalette,
  handleColorChange,
  showColorPicker,
  setShowColorPicker,
  defaultLogo,
}) => {
  return (
    <div>
      {/* INFO PLAN GRATUITO + LOGO POR DEFECTO */}
      {isFreePlan && (
        <div className="alert alert-info d-flex align-items-center mb-4">
          <i className="fas fa-info-circle me-3 fs-4"></i>
          <div>
            <strong>Formule Gratuite</strong>
            <div className="small">
              Votre boutique utilisera un logo par défaut. Vous pourrez le
              personnaliser plus tard avec un plan payant.
            </div>
          </div>
        </div>
      )}

      <div className="row">
        {/* LOGO PREVIEW */}
        <div className="col-md-4 mb-4">
          <label className="form-label fw-bold">
            <i className="fas fa-image me-2 text-primary"></i> Logo de la boutique
          </label>

          <div
            className="border rounded p-3 text-center bg-light"
            style={{ minHeight: '180px' }}
          >
            {isFreePlan ? (
              <>
                <img
                  src={defaultLogo}
                  alt="Logo par défaut"
                  className="img-fluid rounded mb-2"
                  style={{ maxHeight: '120px', objectFit: 'contain' }}
                />
                <div className="small text-muted">
                  Logo par défaut (plan gratuit)
                </div>
              </>
            ) : images.length > 0 ? (
              <img
                src={images[0].url}
                alt="Logo"
                className="img-fluid rounded"
                style={{ maxHeight: '140px', objectFit: 'contain' }}
              />
            ) : (
              <div className="text-muted py-4">
                <i className="fas fa-cloud-upload-alt fa-3x mb-2 d-block"></i>
                Aucun logo
              </div>
            )}
          </div>

          {!isFreePlan && (
            <div className="mt-2">
              <ImageUploadBoutique
                images={images}
                handleChangeImages={handleChangeImages}
                deleteImages={deleteImages}
              />
              {images.length === 0 && (
                <small className="text-danger d-block mt-1">
                  Le logo est obligatoire
                </small>
              )}
            </div>
          )}
        </div>

        {/* CAMPOS PRINCIPALES */}
        <div className="col-md-8">
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label fw-bold">
                Nom de la boutique <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                name="nom_boutique"
                className="form-control"
                value={formData.nom_boutique}
                onChange={handleInputChange}
                placeholder="Ex: Fashion Store Algérie"
                required
              />
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label fw-bold">
                Domaine <span className="text-danger">*</span>
              </label>
              <div className="input-group">
                <input
                  type="text"
                  name="domaine_boutique"
                  className="form-control"
                  value={formData.domaine_boutique}
                  onChange={handleInputChange}
                  placeholder="ma-boutique"
                  required
                />
                <span className="input-group-text">.marketplace.dz</span>
              </div>
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label fw-bold">Slogan</label>
              <input
                type="text"
                name="slogan_boutique"
                className="form-control"
                value={formData.slogan_boutique}
                onChange={handleInputChange}
                placeholder="Ex: La mode à prix discount"
              />
            </div>

            <div className="col-md-6 mb-3">
              <label className="form-label fw-bold">Date de début</label>
              <input
                type="date"
                name="date_debut"
                className="form-control"
                value={formData.date_debut}
                onChange={handleInputChange}
              />
            </div>

            <div className="col-12 mb-3">
              <label className="form-label fw-bold">
                Description <span className="text-danger">*</span>
              </label>
              <textarea
                rows={3}
                name="description_boutique"
                className="form-control"
                value={formData.description_boutique}
                onChange={handleInputChange}
                placeholder="Décrivez votre boutique, vos produits, vos services..."
                required
              />
            </div>
          </div>
        </div>

        {/* COLOR PICKER CON PALETA RÁPIDA */}
        <div className="col-12 mb-3">
          <label className="form-label fw-bold">
            <i className="fas fa-palette me-2 text-primary"></i> Couleur du thème
          </label>

          <div className="d-flex flex-wrap align-items-center gap-2">
            {/* Preview */}
            <div
              className="rounded border shadow-sm"
              style={{
                width: '44px',
                height: '44px',
                backgroundColor: formData.couleur_theme,
                border: '2px solid #ddd',
                cursor: 'pointer',
              }}
              onClick={() => setShowColorPicker(!showColorPicker)}
              title="Choisir une couleur"
            />

            {/* Hex input */}
            <input
              type="text"
              className="form-control"
              value={formData.couleur_theme}
              onChange={(e) => handleColorChange({ hex: e.target.value })}
              placeholder="#2563eb"
              style={{ width: '120px' }}
            />

            {/* Quick palette */}
            <div className="d-flex gap-1 ms-2">
              {colorPalette.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="btn p-0 border-0 rounded-circle"
                  style={{
                    width: '28px',
                    height: '28px',
                    backgroundColor: color,
                    outline:
                      formData.couleur_theme === color ? '2px solid #000' : 'none',
                    outlineOffset: '2px',
                  }}
                  onClick={() => handleColorChange({ hex: color })}
                  title={color}
                />
              ))}
            </div>

            <button
              type="button"
              className="btn btn-outline-primary btn-sm ms-2"
              onClick={() => setShowColorPicker(!showColorPicker)}
            >
              <i className="fas fa-paint-brush me-1"></i> Personnaliser
            </button>
          </div>

          {showColorPicker && (
            <div className="position-relative mt-2">
              <div
                className="position-fixed top-0 start-0 end-0 bottom-0"
                style={{ zIndex: 1040 }}
                onClick={() => setShowColorPicker(false)}
              />
              <div className="position-absolute" style={{ zIndex: 1050 }}>
                <ChromePicker color={formData.couleur_theme} onChange={handleColorChange} />
              </div>
            </div>
          )}
        </div>
      </div>

      <hr className="my-4" />
      <h5 className="mb-4">
        <i className="fas fa-user text-primary me-2"></i> Propriétaire
      </h5>
      <div className="row">
        <div className="col-md-6 mb-3">
          <label className="form-label">Nom complet</label>
          <input
            type="text"
            name="proprietaire.nom"
            className="form-control"
            value={formData.proprietaire.nom}
            onChange={handleInputChange}
          />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">Email</label>
          <input
            type="email"
            name="proprietaire.email"
            className="form-control"
            value={formData.proprietaire.email}
            onChange={handleInputChange}
          />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">Téléphone</label>
          <input
            type="tel"
            name="proprietaire.telephone"
            className="form-control"
            value={formData.proprietaire.telephone}
            onChange={handleInputChange}
            placeholder="05 XX XX XX XX"
          />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">Wilaya</label>
          <input
            type="text"
            name="proprietaire.wilaya"
            className="form-control"
            value={formData.proprietaire.wilaya}
            onChange={handleInputChange}
          />
        </div>
        <div className="col-12 mb-3">
          <label className="form-label">Adresse</label>
          <input
            type="text"
            name="proprietaire.adresse"
            className="form-control"
            value={formData.proprietaire.adresse}
            onChange={handleInputChange}
          />
        </div>
      </div>

      <hr className="my-4" />
      <h5 className="mb-4">
        <i className="fas fa-share-alt text-primary me-2"></i> Réseaux sociaux
      </h5>
      <div className="row">
        <div className="col-md-6 mb-3">
          <label className="form-label">
            <i className="fab fa-facebook text-primary me-1"></i> Facebook
          </label>
          <input
            type="url"
            name="reseaux_sociaux.facebook"
            className="form-control"
            value={formData.reseaux_sociaux.facebook}
            onChange={handleInputChange}
            placeholder="https://facebook.com/..."
          />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">
            <i className="fab fa-instagram text-danger me-1"></i> Instagram
          </label>
          <input
            type="url"
            name="reseaux_sociaux.instagram"
            className="form-control"
            value={formData.reseaux_sociaux.instagram}
            onChange={handleInputChange}
            placeholder="https://instagram.com/..."
          />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">
            <i className="fab fa-tiktok me-1"></i> TikTok
          </label>
          <input
            type="url"
            name="reseaux_sociaux.tiktok"
            className="form-control"
            value={formData.reseaux_sociaux.tiktok}
            onChange={handleInputChange}
            placeholder="https://tiktok.com/..."
          />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">
            <i className="fab fa-whatsapp text-success me-1"></i> WhatsApp
          </label>
          <input
            type="text"
            name="reseaux_sociaux.whatsapp"
            className="form-control"
            value={formData.reseaux_sociaux.whatsapp}
            onChange={handleInputChange}
            placeholder="05 XX XX XX XX"
          />
        </div>
        <div className="col-12 mb-3">
          <label className="form-label">
            <i className="fas fa-globe me-1"></i> Site web
          </label>
          <input
            type="url"
            name="reseaux_sociaux.website"
            className="form-control"
            value={formData.reseaux_sociaux.website}
            onChange={handleInputChange}
            placeholder="https://..."
          />
        </div>
      </div>
    </div>
  );
};

// ============================================================
// STEP 3: PAIEMENT
// ============================================================
const StepPaiement = ({
  formData,
  methodesPaiement,
  handleInputChange,
  transactionId,
  selectedPlan,
}) => {
  return (
    <div>
      <h4 className="mb-4">
        <i className="fas fa-credit-card me-2 text-primary"></i> Paiement de votre
        boutique
      </h4>

      {/* RESUMEN */}
      <div className="card mb-4 border-0 bg-light">
        <div className="card-body">
          <div className="row mb-3">
            <div className="col-md-6">
              <div className="text-muted small">Transaction #</div>
              <div className="h5">{transactionId}</div>
            </div>
            <div className="col-md-6 text-md-end">
              <div className="text-muted small">Date</div>
              <div className="h5">{new Date().toLocaleDateString('fr-FR')}</div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table table-bordered mb-0">
              <thead className="table-light">
                <tr>
                  <th>Désignation</th>
                  <th className="text-end">Montant</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <span className="fw-bold">
                      {formData.nom_boutique || 'Boutique'}
                    </span>
                    <br />
                    <small className="text-muted">
                      Pack {selectedPlan?.planData?.name} -{' '}
                      {selectedPlan?.dureeData?.name}
                    </small>
                  </td>
                  <td className="fw-bold text-primary text-end">
                    {selectedPlan?.montant?.toLocaleString()} DA
                  </td>
                </tr>
              </tbody>
              <tfoot className="table-secondary">
                <tr>
                  <td className="text-end fw-bold">Total TTC</td>
                  <td className="fw-bold text-primary text-end">
                    {selectedPlan?.montant?.toLocaleString()} DA
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      <div className="row">
        {/* INFO CLIENTE */}
        <div className="col-md-6 mb-3">
          <div className="card h-100 border-0 shadow-sm">
            <div className="card-body">
              <h5 className="mb-4">
                <i className="fas fa-user-circle me-2 text-primary"></i>{' '}
                Informations client
              </h5>
              <div className="mb-4">
                <label className="form-label fw-bold">Nom complet</label>
                <input
                  type="text"
                  name="client_nom"
                  className="form-control"
                  value={formData.client_nom || ''}
                  onChange={handleInputChange}
                  placeholder="Entrez votre nom complet"
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label fw-bold">Téléphone</label>
                <input
                  type="tel"
                  name="client_telephone"
                  className="form-control"
                  value={formData.client_telephone || ''}
                  onChange={handleInputChange}
                  placeholder="05 XX XX XX XX"
                  required
                />
              </div>
            </div>
          </div>
        </div>

        {/* MÉTHODE PAIEMENT */}
        <div className="col-md-6 mb-3">
          <div className="card h-100 border-0 shadow-sm">
            <div className="card-body">
              <h5 className="mb-4">
                <i className="fas fa-credit-card me-2 text-primary"></i> Méthode de
                paiement
              </h5>

              <div className="mb-4">
                <select
                  name="methode_paiement"
                  className="form-select form-select-lg"
                  value={formData.methode_paiement || ''}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Choisissez une méthode</option>
                  {methodesPaiement.map((methode) => (
                    <option key={methode.value} value={methode.value}>
                      {methode.label} — {methode.description}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-check mb-4">
                <input
                  type="checkbox"
                  name="accepte_conditions"
                  id="accepte_conditions"
                  className="form-check-input"
                  checked={formData.accepte_conditions || false}
                  onChange={handleInputChange}
                  required
                />
                <label className="form-check-label" htmlFor="accepte_conditions">
                  <strong>J'accepte les conditions générales</strong>
                  <span className="text-danger"> *</span>
                </label>
              </div>

              <div className="alert alert-info mb-0">
                <i className="fas fa-info-circle me-2"></i>
                Après paiement, votre boutique sera activée sous 24-48h.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateBoutiqueWizard;