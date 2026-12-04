// 📂 pages/boutique/CreateBoutiqueWizard.jsx
import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useHistory } from 'react-router-dom';
import { ChromePicker } from 'react-color';
import Planes from './Planes';
import { createBoutique, updateBoutique } from '../../redux/actions/boutiqueAction';

const DEFAULT_LOGO =
  'https://res.cloudinary.com/dfjipgj2o/image/upload/q_auto/f_auto/v1775747960/boutique_to7oea.jpg';

const WILAYAS_DZ = [
  'Alger', 'Oran', 'Constantine', 'Annaba', 'Blida', 'Sétif', 'Batna',
  'Tlemcen', 'Béjaïa', 'Tizi Ouzou', 'Tipaza', 'Boumerdès', 'Chlef', 'Mostaganem',
];

const METHODES_PAIEMENT = [
  { value: 'ccp', label: 'CCP / BaridiMob' },
  { value: 'cib', label: 'Carte CIB' },
  { value: 'edahabia', label: 'Carte Edahabia' },
  { value: 'virement', label: 'Virement bancaire' },
];

const COLOR_PALETTE = [
  '#2563eb', '#dc2626', '#16a34a', '#9333ea', '#f59e0b',
  '#ec4899', '#06b6d4', '#10b981',
];

const CreateBoutiqueWizard = ({ onSuccess, isEdit = false, boutiqueData = null }) => {
  const dispatch = useDispatch();
  const history = useHistory();
  const { auth, socket, alert } = useSelector((state) => state);

  const userFullName = auth?.user?.fullname || auth?.user?.name || auth?.user?.username || '';
  const userEmail = auth?.user?.email || '';
  const userPhone = auth?.user?.mobile || '';

  const [currentStep, setCurrentStep] = useState(1);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState(null);
  const [isFreePlan, setIsFreePlan] = useState(true);
  const [planConfirmed, setPlanConfirmed] = useState(false);

  // Dos colecciones separadas: Logo (images) e Imagen de fondo/portada (header_images)
  const [logoImages, setLogoImages] = useState([]);
  const [bannerImages, setBannerImages] = useState([]);

  const [formData, setFormData] = useState({
    _id: null,
    nom_boutique: '',
    domaine_boutique: '',
    slogan_boutique: '',
    description_boutique: '',
    date_debut: new Date().toISOString().split('T')[0],
    date_expiration: null,
    category: '',
    categorie: '',
    categorySlug: '',
    subCategory: '',
    articleType: '',
    plan: 'gratuit',
    duree: '1',
    proprietaire: {
      nom: userFullName,
      email: userEmail,
      telephone: userPhone,
      wilaya: '',
      adresse: '',
    },
    paymentMethods: {
      cod: true,
      ccp: {
        enabled: false,
        rip: '',
        baridimob: '',
        holderName: '',
      },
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
    client_nom: userFullName,
    client_telephone: userPhone,
    accepte_conditions: false,
  });

  // Limpieza segura de URLs blob al desmontar o cambiar archivos
  useEffect(() => {
    return () => {
      logoImages.forEach((img) => {
        if (img.url?.startsWith('blob:')) URL.revokeObjectURL(img.url);
      });
    };
  }, [logoImages]);

  useEffect(() => {
    return () => {
      bannerImages.forEach((img) => {
        if (img.url?.startsWith('blob:')) URL.revokeObjectURL(img.url);
      });
    };
  }, [bannerImages]);

  useEffect(() => {
    if (alert?.error) setError(alert.error);
    if (alert?.success) setSuccess(alert.success);
  }, [alert]);

  // Precarga en modo edición
  useEffect(() => {
    if (!isEdit || !boutiqueData) return;

    const catId =
      typeof boutiqueData.category === 'object'
        ? boutiqueData.category?._id
        : boutiqueData.category || boutiqueData.categorie || '';

    const loadedForm = {
      _id: boutiqueData._id || boutiqueData.id || null,
      nom_boutique: boutiqueData.nom_boutique || '',
      domaine_boutique: boutiqueData.domaine_boutique || '',
      slogan_boutique: boutiqueData.slogan_boutique || '',
      description_boutique: boutiqueData.description_boutique || '',
      date_debut:
        boutiqueData.date_debut?.split('T')[0] ||
        new Date().toISOString().split('T')[0],
      date_expiration: boutiqueData.date_fin || null,
      category: catId,
      categorie: catId,
      categorySlug: boutiqueData.subCategory || '',
      subCategory: boutiqueData.subCategory || '',
      articleType: boutiqueData.articleType || '',
      plan: boutiqueData.plan || 'gratuit',
      duree:
        boutiqueData.duree_abonnement === '3mois'
          ? '3'
          : boutiqueData.duree_abonnement === '6mois'
          ? '6'
          : boutiqueData.duree_abonnement === '1an'
          ? '12'
          : '1',
      proprietaire: {
        nom: boutiqueData.proprietaire?.nom || userFullName,
        email: boutiqueData.proprietaire?.email || userEmail,
        telephone: boutiqueData.proprietaire?.telephone || userPhone,
        wilaya: boutiqueData.proprietaire?.wilaya || '',
        adresse: boutiqueData.proprietaire?.adresse || '',
      },
      paymentMethods: {
        cod: boutiqueData.paymentMethods?.cod !== false,
        ccp: {
          enabled: Boolean(boutiqueData.paymentMethods?.ccp?.enabled),
          rip: boutiqueData.paymentMethods?.ccp?.rip || '',
          baridimob: boutiqueData.paymentMethods?.ccp?.baridimob || '',
          holderName: boutiqueData.paymentMethods?.ccp?.holderName || '',
        },
      },
      user: boutiqueData.user?._id || boutiqueData.user || auth?.user?._id || null,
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
      client_nom: boutiqueData.client_nom || userFullName,
      client_telephone: boutiqueData.client_telephone || userPhone,
      accepte_conditions: false,
    };

    setFormData(loadedForm);
    setIsFreePlan(loadedForm.plan === 'gratuit');
    setPlanConfirmed(true);
    setSelectedPlan({ plan: loadedForm.plan, isFree: loadedForm.plan === 'gratuit' });

    if (Array.isArray(boutiqueData.images) && boutiqueData.images.length > 0) {
      setLogoImages(
        boutiqueData.images.map((img, i) => ({
          url: img.url,
          public_id: img.public_id || `logo_${i}`,
          isExisting: true,
        }))
      );
    }

    if (Array.isArray(boutiqueData.header_images) && boutiqueData.header_images.length > 0) {
      setBannerImages(
        boutiqueData.header_images.map((img, i) => ({
          url: img.url,
          public_id: img.public_id || `banner_${i}`,
          isExisting: true,
        }))
      );
    }
  }, [isEdit, boutiqueData, auth?.user?._id, userFullName, userEmail, userPhone]);

  // Manejo de archivos para Logo (máx 1) o Fondo (máx 1 o varios)
  const handleSingleImageChange = (e, setter, label) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError(`Format non supporté pour ${label}`);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError(`${label} trop volumineuse (max 5 MB)`);
      return;
    }

    setError('');
    setter([
      {
        url: URL.createObjectURL(file),
        name: file.name,
        file,
        isExisting: false,
      },
    ]);
  };

  const removeImage = (setter, currentList) => {
    currentList.forEach((img) => {
      if (img.url?.startsWith('blob:')) URL.revokeObjectURL(img.url);
    });
    setter([]);
  };

  // Cambios de campos genéricos, anidados y sincronización de contacto de facturación
  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    const val = type === 'checkbox' ? checked : value;

    if (name.startsWith('paymentMethods.ccp.')) {
      const field = name.split('.')[2];
      setFormData((prev) => ({
        ...prev,
        paymentMethods: {
          ...prev.paymentMethods,
          ccp: {
            ...prev.paymentMethods.ccp,
            [field]: val,
          },
        },
      }));
      return;
    }

    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData((prev) => {
        const nextParent = { ...prev[parent], [child]: val };
        // Evita pedir teléfono y nombre dos veces: sincroniza por defecto si el cliente aún no los editó aparte
        const nextBilling =
          parent === 'proprietaire' && child === 'nom' && !prev.client_nom
            ? { client_nom: val }
            : parent === 'proprietaire' && child === 'telephone' && !prev.client_telephone
            ? { client_telephone: val }
            : {};

        return {
          ...prev,
          [parent]: nextParent,
          ...nextBilling,
        };
      });
      return;
    }

    setFormData((prev) => {
      const updated = { ...prev, [name]: val };
      if (name === 'nom_boutique' && !prev.domaine_boutique && !isEdit) {
        const slug = String(val)
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
        updated.domaine_boutique = slug || `boutique-${Date.now().toString().slice(-4)}`;
      }
      return updated;
    });
  };

  const handlePlanSelect = (planData) => {
    const bonusMonths = planData?.dureeData?.bonus?.includes('3')
      ? 3
      : planData?.dureeData?.bonus?.includes('1')
      ? 1
      : 0;

    setSelectedPlan(planData);
    setIsFreePlan(Boolean(planData.isFree));
    setPlanConfirmed(true);

    setFormData((prev) => ({
      ...prev,
      category: planData.category || prev.category,
      categorie: planData.category || prev.categorie,
      categorySlug: planData.categorySlug || 'boutiques',
      subCategory: planData.subCategory || 'boutiques',
      articleType: '',
      plan: planData.plan,
      duree: planData.duree,
      mois_offerts: bonusMonths,
      montant_initial: planData.montant || 0,
      montant_ttc: planData.montant || 0,
    }));
  };

  // Pasos visibles: 1 Plan -> 2 Identidad y visuales -> 3 Contacto y cobros -> 4 Pago (solo planes de pago)
  const steps = isFreePlan
    ? [
        { num: 1, label: 'Plan', icon: '💎' },
        { num: 2, label: 'Identité & Visuels', icon: '🏪' },
        { num: 3, label: 'Contact & Paiements', icon: '📍' },
      ]
    : [
        { num: 1, label: 'Plan', icon: '💎' },
        { num: 2, label: 'Identité & Visuels', icon: '🏪' },
        { num: 3, label: 'Contact & Paiements', icon: '📍' },
        { num: 4, label: 'Règlement', icon: '💳' },
      ];

  const totalSteps = steps.length;
  const isFinalStep = currentStep === totalSteps;

  const validateStep = (step) => {
    if (step === 1) return planConfirmed && Boolean(formData.category || formData.categorie);
    if (step === 2) {
      return (
        formData.nom_boutique.trim().length > 0 &&
        formData.description_boutique.trim().length > 0
      );
    }
    if (step === 3) {
      return (
        formData.proprietaire.wilaya.trim().length > 0 &&
        formData.proprietaire.telephone.trim().length > 0
      );
    }
    if (step === 4 && !isFreePlan) {
      return (
        Boolean(formData.methode_paiement) &&
        Boolean(formData.client_telephone.trim()) &&
        Boolean(formData.accepte_conditions)
      );
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setError('');
      setCurrentStep((prev) => Math.min(prev + 1, totalSteps));
      return;
    }

    if (currentStep === 1) setError('Veuillez confirmer votre plan et votre activité.');
    else if (currentStep === 2) setError('Nom et description de la boutique requis.');
    else if (currentStep === 3) setError('Téléphone et wilaya requis pour la boutique.');
    else if (currentStep === 4) {
      setError('Sélectionnez un moyen de paiement, un téléphone et acceptez les conditions.');
    }
  };

  const handlePrev = () => {
    setError('');
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const preparePayload = () => {
    const cleanBase = (formData.nom_boutique || 'boutique')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const slug = boutiqueData?.slug || `${cleanBase || 'boutique'}-${Date.now().toString().slice(-6)}`;
    const domaine_boutique = formData.domaine_boutique.trim() || slug;
    const categoryId = formData.category || formData.categorie;
    const userId =
      (typeof formData.user === 'object' ? formData.user?._id : formData.user) ||
      auth?.user?._id;

    return {
      nom_boutique: formData.nom_boutique.trim(),
      domaine_boutique,
      slug,
      slogan_boutique: formData.slogan_boutique.trim(),
      description_boutique: formData.description_boutique.trim(),
      date_debut: formData.date_debut,
      date_fin: formData.date_expiration || null,
      category: categoryId,
      categorie: categoryId,
      subCategory: formData.subCategory || 'boutiques',
      articleType: '',
      plan: formData.plan,
      duree_abonnement:
        formData.plan === 'gratuit'
          ? 'illimite'
          : formData.duree === '3'
          ? '3mois'
          : formData.duree === '6'
          ? '6mois'
          : formData.duree === '12'
          ? '1an'
          : '1mois',
      user: userId,
      proprietaire: {
        nom: formData.proprietaire.nom.trim() || userFullName,
        email: formData.proprietaire.email.trim() || userEmail,
        telephone: formData.proprietaire.telephone.trim(),
        wilaya: formData.proprietaire.wilaya.trim(),
        adresse: formData.proprietaire.adresse.trim(),
      },
      paymentMethods: {
        cod: Boolean(formData.paymentMethods.cod),
        ccp: {
          enabled: Boolean(formData.paymentMethods.ccp.enabled),
          rip: formData.paymentMethods.ccp.enabled ? formData.paymentMethods.ccp.rip.trim() : '',
          baridimob: formData.paymentMethods.ccp.enabled
            ? formData.paymentMethods.ccp.baridimob.trim()
            : '',
          holderName: formData.paymentMethods.ccp.enabled
            ? formData.paymentMethods.ccp.holderName.trim()
            : '',
        },
      },
      reseaux_sociaux: {
        facebook: formData.reseaux_sociaux.facebook.trim(),
        instagram: formData.reseaux_sociaux.instagram.trim(),
        tiktok: formData.reseaux_sociaux.tiktok.trim(),
        whatsapp: formData.reseaux_sociaux.whatsapp.trim(),
        website: formData.reseaux_sociaux.website.trim(),
      },
      couleur_theme: formData.couleur_theme,
      montant_initial: formData.montant_initial,
      mois_offerts: formData.mois_offerts,
      montant_ttc: formData.montant_ttc,
      methode_paiement: isFreePlan ? '' : formData.methode_paiement,
      client_nom: (formData.client_nom || formData.proprietaire.nom || userFullName).trim(),
      client_telephone: (
        formData.client_telephone || formData.proprietaire.telephone
      ).trim(),
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.category && !formData.categorie) {
      setError('La catégorie de la boutique est requise.');
      return;
    }
    if (!isFreePlan && !validateStep(4)) {
      setError('Veuillez compléter les informations de paiement et accepter les conditions.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    try {
      const payload = preparePayload();
      // Enviamos logoImages y bannerImages separadas para que el action suba ambos tipos de imagen
      const actionParams = {
        boutiqueData: payload,
        images: logoImages,
        headerImages: bannerImages,
        auth,
        socket,
      };

      const res =
        isEdit && formData._id
          ? await dispatch(updateBoutique({ ...actionParams, boutiqueId: formData._id }))
          : await dispatch(createBoutique(actionParams));

      setSuccess(res?.message || 'Boutique enregistrée avec succès.');
      setTimeout(() => {
        if (onSuccess) onSuccess(res?.boutique);
        else history.push('/mes-boutiques');
      }, 1200);
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Erreur lors de l’enregistrement');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container px-0">
      <div className="text-center mb-4">
        <h2 className="fw-bold mb-1">
          {isEdit ? 'Modifier ma boutique' : 'Créer ma boutique'}
        </h2>
        <p className="text-muted mb-0">
          Étape {currentStep} sur {totalSteps}
        </p>
      </div>

      {/* Barra de progreso Bootstrap 5 */}
      <div className="card border-0 shadow-sm mb-4">
        <div className="card-body py-3">
          <div className="d-flex justify-content-between mb-2">
            {steps.map((s) => {
              const active = currentStep === s.num;
              const done = currentStep > s.num;
              return (
                <div key={s.num} className="text-center flex-fill">
                  <span
                    className={`d-inline-flex align-items-center justify-content-center rounded-circle fw-bold ${
                      active
                        ? 'bg-primary text-white'
                        : done
                        ? 'bg-success text-white'
                        : 'bg-light text-muted border'
                    }`}
                    style={{ width: '38px', height: '38px' }}
                  >
                    {done ? '✓' : s.icon}
                  </span>
                  <div className={`small mt-1 ${active ? 'fw-bold text-primary' : 'text-muted'}`}>
                    {s.label}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="progress" style={{ height: '6px' }}>
            <div
              className="progress-bar bg-primary"
              role="progressbar"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Cuerpo del paso activo */}
      <form onSubmit={handleSubmit} noValidate>
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4 p-md-5">
            {currentStep === 1 && (
              <Planes
                onSelect={handlePlanSelect}
                initialData={{
                  category: formData.category,
                  subCategory: formData.subCategory,
                  plan: formData.plan,
                  duree: formData.duree,
                }}
              />
            )}

            {currentStep === 2 && (
              <StepIdentiteVisuels
                formData={formData}
                logoImages={logoImages}
                bannerImages={bannerImages}
                showColorPicker={showColorPicker}
                setShowColorPicker={setShowColorPicker}
                onInputChange={handleInputChange}
                onColorChange={(c) => setFormData((prev) => ({ ...prev, couleur_theme: c.hex }))}
                onLogoChange={(e) => handleSingleImageChange(e, setLogoImages, 'le logo')}
                onBannerChange={(e) =>
                  handleSingleImageChange(e, setBannerImages, 'l’image de fond')
                }
                onRemoveLogo={() => removeImage(setLogoImages, logoImages)}
                onRemoveBanner={() => removeImage(setBannerImages, bannerImages)}
              />
            )}

            {currentStep === 3 && (
              <StepContactPaiements
                formData={formData}
                onInputChange={handleInputChange}
              />
            )}

            {currentStep === 4 && !isFreePlan && (
              <StepReglement
                formData={formData}
                onInputChange={handleInputChange}
              />
            )}
          </div>
        </div>

        {error && (
          <div className="alert alert-danger alert-dismissible fade show" role="alert">
            {error}
            <button type="button" className="btn-close" onClick={() => setError('')} />
          </div>
        )}

        {success && (
          <div className="alert alert-success" role="alert">
            {success}
          </div>
        )}

        {/* Botones de navegación */}
        <div className="d-flex justify-content-between align-items-center">
          {currentStep > 1 ? (
            <button
              type="button"
              className="btn btn-outline-secondary btn-lg px-4"
              onClick={handlePrev}
              disabled={isSubmitting}
            >
              Retour
            </button>
          ) : (
            <div />
          )}

          {!isFinalStep ? (
            <button
              type="button"
              className="btn btn-primary btn-lg px-4"
              onClick={handleNext}
              disabled={isSubmitting}
            >
              Suivant
            </button>
          ) : (
            <button
              type="submit"
              className="btn btn-success btn-lg px-4"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" />
                  Enregistrement...
                </>
              ) : isFreePlan ? (
                'Créer ma boutique gratuite'
              ) : isEdit ? (
                'Mettre à jour'
              ) : (
                'Confirmer et payer'
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};

// ============================================================
// PASO 2: IDENTIDAD + LOGO + IMAGEN DE FONDO + COLOR
// ============================================================
const StepIdentiteVisuels = ({
  formData,
  logoImages,
  bannerImages,
  showColorPicker,
  setShowColorPicker,
  onInputChange,
  onColorChange,
  onLogoChange,
  onBannerChange,
  onRemoveLogo,
  onRemoveBanner,
}) => {
  const activeLogoUrl = logoImages[0]?.url || DEFAULT_LOGO;
  const activeBannerUrl = bannerImages[0]?.url || '';

  return (
    <div className="row g-4">
      <div className="col-md-6">
        <label className="form-label fw-semibold">
          Nom de la boutique <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          name="nom_boutique"
          className="form-control"
          value={formData.nom_boutique}
          onChange={onInputChange}
          placeholder="Ex: Atelier Réghaïa"
        />
      </div>

      <div className="col-md-6">
        <label className="form-label fw-semibold">Domaine / URL</label>
        <div className="input-group">
          <input
            type="text"
            name="domaine_boutique"
            className="form-control"
            value={formData.domaine_boutique}
            onChange={onInputChange}
            placeholder="atelier-reghaia"
          />
          <span className="input-group-text">.marketplace.dz</span>
        </div>
      </div>

      <div className="col-md-8">
        <label className="form-label fw-semibold">Slogan</label>
        <input
          type="text"
          name="slogan_boutique"
          className="form-control"
          value={formData.slogan_boutique}
          onChange={onInputChange}
          placeholder="Phrase courte de votre boutique"
        />
      </div>

      <div className="col-md-4">
        <label className="form-label fw-semibold">Date de début</label>
        <input
          type="date"
          name="date_debut"
          className="form-control"
          value={formData.date_debut}
          onChange={onInputChange}
        />
      </div>

      <div className="col-12">
        <label className="form-label fw-semibold">
          Description <span className="text-danger">*</span>
        </label>
        <textarea
          rows={3}
          name="description_boutique"
          className="form-control"
          value={formData.description_boutique}
          onChange={onInputChange}
          placeholder="Présentez vos produits ou services..."
        />
      </div>

      {/* Imagen 1: Logo de la boutique */}
      <div className="col-md-6">
        <div className="card h-100 border bg-light">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <label className="form-label fw-bold mb-0">1. Logo de la boutique</label>
              {logoImages.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={onRemoveLogo}
                >
                  Retirer
                </button>
              )}
            </div>

            <div className="border rounded bg-white p-3 text-center mb-3" style={{ height: '140px' }}>
              <img
                src={activeLogoUrl}
                alt="Aperçu logo"
                className="h-100"
                style={{ maxWidth: '100%', objectFit: 'contain' }}
              />
            </div>

            <input
              type="file"
              accept="image/*"
              className="form-control form-control-sm"
              onChange={onLogoChange}
            />
          </div>
        </div>
      </div>

      {/* Imagen 2: Imagen de fondo / portada de la boutique */}
      <div className="col-md-6">
        <div className="card h-100 border bg-light">
          <div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <label className="form-label fw-bold mb-0">2. Image de fond / bannière</label>
              {bannerImages.length > 0 && (
                <button
                  type="button"
                  className="btn btn-sm btn-outline-danger"
                  onClick={onRemoveBanner}
                >
                  Retirer
                </button>
              )}
            </div>

            <div
              className="border rounded bg-white p-2 text-center mb-3 d-flex align-items-center justify-content-center"
              style={{ height: '140px', overflow: 'hidden' }}
            >
              {activeBannerUrl ? (
                <img
                  src={activeBannerUrl}
                  alt="Aperçu fond boutique"
                  className="w-100 h-100 rounded"
                  style={{ objectFit: 'cover' }}
                />
              ) : (
                <span className="text-muted small">Aucune image de fond sélectionnée</span>
              )}
            </div>

            <input
              type="file"
              accept="image/*"
              className="form-control form-control-sm"
              onChange={onBannerChange}
            />
          </div>
        </div>
      </div>

      {/* Color del tema */}
      <div className="col-12">
        <label className="form-label fw-bold d-block">Couleur principale du thème</label>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <input
            type="color"
            className="form-control form-control-color"
            value={formData.couleur_theme}
            onChange={(e) => onColorChange({ hex: e.target.value })}
          />
          {COLOR_PALETTE.map((hex) => (
            <button
              key={hex}
              type="button"
              className="btn p-0 rounded-circle border"
              style={{
                width: '28px',
                height: '28px',
                backgroundColor: hex,
                outline: formData.couleur_theme === hex ? '2px solid #000' : 'none',
              }}
              onClick={() => onColorChange({ hex })}
            />
          ))}
          <button
            type="button"
            className="btn btn-sm btn-outline-secondary ms-1"
            onClick={() => setShowColorPicker(!showColorPicker)}
          >
            Palette avancée
          </button>
        </div>

        {showColorPicker && (
          <div className="mt-2">
            <ChromePicker color={formData.couleur_theme} onChange={onColorChange} />
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================
// PASO 3: PROPIETARIO, REDES Y MÉTODOS DE COBRO EN TIENDA
// ============================================================
const StepContactPaiements = ({ formData, onInputChange }) => {
  const ccpEnabled = Boolean(formData.paymentMethods?.ccp?.enabled);

  return (
    <div className="row g-4">
      <div className="col-md-6">
        <label className="form-label fw-semibold">Nom du responsable</label>
        <input
          type="text"
          name="proprietaire.nom"
          className="form-control"
          value={formData.proprietaire.nom}
          onChange={onInputChange}
        />
      </div>

      <div className="col-md-6">
        <label className="form-label fw-semibold">
          Téléphone <span className="text-danger">*</span>
        </label>
        <input
          type="tel"
          name="proprietaire.telephone"
          className="form-control"
          value={formData.proprietaire.telephone}
          onChange={onInputChange}
          placeholder="0550 00 00 00"
        />
      </div>

      <div className="col-md-6">
        <label className="form-label fw-semibold">Email de contact</label>
        <input
          type="email"
          name="proprietaire.email"
          className="form-control"
          value={formData.proprietaire.email}
          onChange={onInputChange}
        />
      </div>

      <div className="col-md-6">
        <label className="form-label fw-semibold">
          Wilaya <span className="text-danger">*</span>
        </label>
        <select
          name="proprietaire.wilaya"
          className="form-select"
          value={formData.proprietaire.wilaya}
          onChange={onInputChange}
        >
          <option value="">Choisir une wilaya</option>
          {WILAYAS_DZ.map((w) => (
            <option key={w} value={w}>{w}</option>
          ))}
        </select>
      </div>

      <div className="col-12">
        <label className="form-label fw-semibold">Adresse</label>
        <input
          type="text"
          name="proprietaire.adresse"
          className="form-control"
          value={formData.proprietaire.adresse}
          onChange={onInputChange}
          placeholder="Adresse ou repère local"
        />
      </div>

      {/* Métodos de cobro de la tienda hacia sus clientes */}
      <div className="col-12">
        <div className="card border bg-light">
          <div className="card-body">
            <h6 className="fw-bold mb-3">Encaissement des commandes clients</h6>

            <div className="form-check form-switch mb-3">
              <input
                type="checkbox"
                id="codSwitch"
                name="paymentMethods.cod"
                className="form-check-input"
                checked={Boolean(formData.paymentMethods.cod)}
                onChange={onInputChange}
              />
              <label htmlFor="codSwitch" className="form-check-label fw-semibold">
                Paiement à la livraison (COD)
              </label>
            </div>

            <div className="form-check form-switch mb-3">
              <input
                type="checkbox"
                id="ccpSwitch"
                name="paymentMethods.ccp.enabled"
                className="form-check-input"
                checked={ccpEnabled}
                onChange={onInputChange}
              />
              <label htmlFor="ccpSwitch" className="form-check-label fw-semibold">
                CCP / BaridiMob
              </label>
            </div>

            {ccpEnabled && (
              <div className="row g-3 mt-1">
                <div className="col-md-4">
                  <input
                    type="text"
                    name="paymentMethods.ccp.holderName"
                    className="form-control bg-white"
                    value={formData.paymentMethods.ccp.holderName}
                    onChange={onInputChange}
                    placeholder="Titulaire du compte"
                  />
                </div>
                <div className="col-md-4">
                  <input
                    type="text"
                    name="paymentMethods.ccp.rip"
                    className="form-control bg-white"
                    value={formData.paymentMethods.ccp.rip}
                    onChange={onInputChange}
                    placeholder="RIP (20 chiffres)"
                  />
                </div>
                <div className="col-md-4">
                  <input
                    type="text"
                    name="paymentMethods.ccp.baridimob"
                    className="form-control bg-white"
                    value={formData.paymentMethods.ccp.baridimob}
                    onChange={onInputChange}
                    placeholder="Numéro / ID BaridiMob"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Redes sociales */}
      <div className="col-md-6">
        <label className="form-label small fw-semibold">WhatsApp</label>
        <input
          type="text"
          name="reseaux_sociaux.whatsapp"
          className="form-control"
          value={formData.reseaux_sociaux.whatsapp}
          onChange={onInputChange}
          placeholder="2135..."
        />
      </div>
      <div className="col-md-6">
        <label className="form-label small fw-semibold">Facebook</label>
        <input
          type="text"
          name="reseaux_sociaux.facebook"
          className="form-control"
          value={formData.reseaux_sociaux.facebook}
          onChange={onInputChange}
          placeholder="https://facebook.com/..."
        />
      </div>
      <div className="col-md-4">
        <label className="form-label small fw-semibold">Instagram</label>
        <input
          type="text"
          name="reseaux_sociaux.instagram"
          className="form-control"
          value={formData.reseaux_sociaux.instagram}
          onChange={onInputChange}
        />
      </div>
      <div className="col-md-4">
        <label className="form-label small fw-semibold">TikTok</label>
        <input
          type="text"
          name="reseaux_sociaux.tiktok"
          className="form-control"
          value={formData.reseaux_sociaux.tiktok}
          onChange={onInputChange}
        />
      </div>
      <div className="col-md-4">
        <label className="form-label small fw-semibold">Site web</label>
        <input
          type="text"
          name="reseaux_sociaux.website"
          className="form-control"
          value={formData.reseaux_sociaux.website}
          onChange={onInputChange}
        />
      </div>
    </div>
  );
};

// ============================================================
// PASO 4: PAGO DEL PLAN (SOLO PLANES DE PAGO)
// ============================================================
const StepReglement = ({ formData, onInputChange }) => {
  return (
    <div className="row g-4">
      <div className="col-12">
        <div className="p-3 rounded bg-light border d-flex justify-content-between align-items-center">
          <div>
            <div className="text-muted small">Plan sélectionné : {formData.plan}</div>
            <div className="fw-bold">Durée : {formData.duree} mois</div>
          </div>
          <div className="h4 mb-0 fw-bold text-primary">
            {(formData.montant_ttc || 0).toLocaleString()} DA
          </div>
        </div>
      </div>

      <div className="col-md-6">
        <label className="form-label fw-semibold">
          Nom de facturation <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          name="client_nom"
          className="form-control"
          value={formData.client_nom}
          onChange={onInputChange}
        />
      </div>

      <div className="col-md-6">
        <label className="form-label fw-semibold">
          Téléphone de facturation <span className="text-danger">*</span>
        </label>
        <input
          type="tel"
          name="client_telephone"
          className="form-control"
          value={formData.client_telephone}
          onChange={onInputChange}
        />
      </div>

      <div className="col-12">
        <label className="form-label fw-semibold">
          Moyen de paiement <span className="text-danger">*</span>
        </label>
        <div className="row g-2">
          {METHODES_PAIEMENT.map((m) => (
            <div key={m.value} className="col-6 col-md-3">
              <button
                type="button"
                className={`btn w-100 py-2 border ${
                  formData.methode_paiement === m.value
                    ? 'btn-primary text-white'
                    : 'btn-light text-dark'
                }`}
                onClick={() =>
                  onInputChange({ target: { name: 'methode_paiement', value: m.value } })
                }
              >
                {m.label}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="col-12">
        <div className="form-check">
          <input
            type="checkbox"
            id="acceptConditions"
            name="accepte_conditions"
            className="form-check-input"
            checked={Boolean(formData.accepte_conditions)}
            onChange={onInputChange}
          />
          <label htmlFor="acceptConditions" className="form-check-label">
            J&apos;accepte les conditions d&apos;utilisation et la politique de validation de la boutique.
          </label>
        </div>
      </div>
    </div>
  );
};

export default CreateBoutiqueWizard;