// 📂 src/components/boutique/Planes.jsx - SOLO RAMA "BOUTIQUES" CON IMÁGENES
import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Badge, Button, Form, Card, Spinner } from 'react-bootstrap';
import { FaCheck, FaGift, FaClock, FaStore, FaCalendarAlt } from 'react-icons/fa';
import { getCategoryTree } from '../../redux/actions/categoryAction';

// ============================================
// PLANES DISPONIBLES
// ============================================
const PLANS = [
  {
    id: 'gratuit',
    name: 'Gratuit',
    price: 0,
    period: '5 jours',
    icon: '🎁',
    color: 'secondary',
    gradient: 'linear-gradient(135deg, #6c757d 0%, #495057 100%)',
    features: [
      'Boutique de base',
      "Jusqu'à 20 produits",
      'Stockage 100 MB',
      'Support par email',
    ],
    badge: 'Démarrage',
  },
  {
    id: 'basique',
    name: 'Basique',
    price: 3000,
    period: 'mois',
    icon: '⭐',
    color: 'primary',
    gradient: 'linear-gradient(135deg, #0d6efd 0%, #0a58ca 100%)',
    features: [
      'Boutique professionnelle',
      "Jusqu'à 100 produits",
      'Stockage 500 MB',
      'Support prioritaire',
      'Statistiques avancées',
      'Nom de domaine personnalisé',
    ],
    badge: 'Populaire',
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 15000,
    period: 'mois',
    icon: '💎',
    color: 'warning',
    gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
    features: [
      'Boutique illimitée',
      'Produits illimités',
      'Stockage 2 GB',
      'Support 24/7',
      'Marketing tools',
      'API Access',
      'Certificat SSL offert',
    ],
    badge: 'Recommandé',
  },
  {
    id: 'entreprise',
    name: 'Entreprise',
    price: 35000,
    period: 'mois',
    icon: '🏢',
    color: 'success',
    gradient: 'linear-gradient(135deg, #198754 0%, #0f5132 100%)',
    features: [
      'Solution complète',
      'Multi-vendeurs',
      'Stockage 10 GB',
      'Support dédié',
      'Formation incluse',
      'SLA 99.9%',
      'Compte manager',
    ],
    badge: 'Ultimate',
  },
];

// ============================================
// HELPER PARA RENDERIZAR IMÁGENES DE ICONO SIN TEXTO /icons/...
// ============================================
const CategoryIconImage = ({ icon, alt, size = 36 }) => {
  const [imgError, setImgError] = useState(false);

  const isImageUrl =
    typeof icon === 'string' &&
    (icon.startsWith('/') || icon.startsWith('http://') || icon.startsWith('https://'));

  if (isImageUrl && !imgError) {
    return (
      <img
        src={icon}
        alt={alt || 'Catégorie'}
        width={size}
        height={size}
        style={{ objectFit: 'contain', flexShrink: 0 }}
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <span
      className="d-inline-flex align-items-center justify-content-center rounded bg-primary-subtle text-primary"
      style={{ width: `${size}px`, height: `${size}px`, flexShrink: 0 }}
    >
      <FaStore size={Math.round(size * 0.55)} />
    </span>
  );
};

// ============================================
// COMPONENTE PRINCIPAL
// ============================================
const Planes = ({ onSelect, initialData = {} }) => {
  const dispatch = useDispatch();

  const categoryState = useSelector((state) => state.category || {});
  const rawTree =
    categoryState.categoryTree ||
    categoryState.tree ||
    categoryState.categories ||
    [];
  const loadingCategories = Boolean(categoryState.loading);

  const [selectedCategory, setSelectedCategory] = useState(
    initialData.category || initialData.categorie || ''
  );
  const [selectedActivity, setSelectedActivity] = useState(
    initialData.subCategory || ''
  );
  const [selectedPlan, setSelectedPlan] = useState(initialData.plan || 'gratuit');
  const [selectedDuration, setSelectedDuration] = useState(initialData.duree || '1');
  const [expirationDate, setExpirationDate] = useState('');
  const [isFreePlan, setIsFreePlan] = useState(true);

  useEffect(() => {
    if (!Array.isArray(rawTree) || rawTree.length === 0) {
      dispatch(getCategoryTree());
    }
  }, [dispatch, rawTree]);

  // Extrae únicamente la categoría raíz "Boutiques" (nivel 1)
  const boutiqueRoot = useMemo(() => {
    if (!Array.isArray(rawTree)) return null;

    return (
      rawTree.find(
        (cat) =>
          (cat.level === 1 || cat.level === undefined) &&
          cat.isActive !== false &&
          (cat.slug === 'boutiques' ||
            cat.slug === 'boutique' ||
            (cat.name || '').toLowerCase() === 'boutiques' ||
            (cat.name || '').toLowerCase() === 'boutique')
      ) || null
    );
  }, [rawTree]);

  // Preselecciona automáticamente "Boutiques" cuando llega de MongoDB
  useEffect(() => {
    if (boutiqueRoot?._id && !selectedCategory) {
      setSelectedCategory(boutiqueRoot._id);
    }
  }, [boutiqueRoot, selectedCategory]);

  // Subcategorías de nivel 2 dentro de "Boutiques" (nivel 3 oculto)
  const availableActivities = useMemo(() => {
    if (!boutiqueRoot || !Array.isArray(boutiqueRoot.children)) return [];

    return boutiqueRoot.children
      .filter((sub) => sub.level !== 3 && sub.isActive !== false)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [boutiqueRoot]);

  const freeDurations = [
    { id: '1', name: '1 jour', days: 1, price: 0 },
    { id: '2', name: '2 jours', days: 2, price: 0 },
    { id: '3', name: '3 jours', days: 3, price: 0 },
    { id: '4', name: '4 jours', days: 4, price: 0 },
    { id: '5', name: '5 jours', days: 5, price: 0 },
  ];

  const paidDurations = [
    { id: '1', name: '1 mois', months: 1, bonus: null, discount: 0 },
    { id: '3', name: '3 mois', months: 3, bonus: null, discount: 5 },
    { id: '6', name: '6 mois', months: 6, bonus: '1 mois offert', discount: 10 },
    { id: '12', name: '12 mois', months: 12, bonus: '3 mois offerts', discount: 15 },
  ];

  useEffect(() => {
    setIsFreePlan(selectedPlan === 'gratuit');
    if (selectedPlan === 'gratuit') {
      if (!freeDurations.find((d) => d.id === selectedDuration)) {
        setSelectedDuration('1');
      }
    } else {
      if (!paidDurations.find((d) => d.id === selectedDuration)) {
        setSelectedDuration('1');
      }
    }
  }, [selectedPlan]);

  // Calcular fecha de expiración
  useEffect(() => {
    if (selectedPlan && selectedDuration) {
      const today = new Date();
      const expiryDate = new Date(today);

      if (isFreePlan) {
        const duration = freeDurations.find((d) => d.id === selectedDuration);
        if (duration) {
          expiryDate.setDate(today.getDate() + duration.days);
        }
      } else {
        const duration = paidDurations.find((d) => d.id === selectedDuration);
        if (duration) {
          expiryDate.setMonth(today.getMonth() + duration.months);
          if (duration.bonus) {
            const bonusMonths = duration.bonus.includes('1 mois')
              ? 1
              : duration.bonus.includes('3 mois')
              ? 3
              : 0;
            expiryDate.setMonth(expiryDate.getMonth() + bonusMonths);
          }
        }
      }

      setExpirationDate(expiryDate.toLocaleDateString('fr-FR'));
    }
  }, [selectedPlan, selectedDuration, isFreePlan]);

  const isCategorySelected = Boolean(selectedCategory && boutiqueRoot);
  const hasActivities = availableActivities.length > 0;
  const isActivityValid = hasActivities ? Boolean(selectedActivity) : true;
  const isComplete =
    isCategorySelected && isActivityValid && selectedPlan && selectedDuration;

  const currentActivityObj = useMemo(() => {
    if (!selectedActivity) return null;
    return (
      availableActivities.find(
        (a) =>
          String(a.slug) === String(selectedActivity) ||
          String(a._id) === String(selectedActivity)
      ) || null
    );
  }, [availableActivities, selectedActivity]);

  const calculateTotalAmount = () => {
    if (isFreePlan) return 0;

    const planData = PLANS.find((p) => p.id === selectedPlan);
    const durationData = paidDurations.find((d) => d.id === selectedDuration);

    if (!planData || !durationData) return 0;

    let amount = planData.price * (durationData.months || 1);
    if (durationData.discount > 0) {
      amount = amount * (1 - durationData.discount / 100);
    }

    return Math.round(amount);
  };

  const getSelectionData = () => {
    const selectedPlanData = PLANS.find((p) => p.id === selectedPlan);
    const durationData = isFreePlan
      ? freeDurations.find((d) => d.id === selectedDuration)
      : paidDurations.find((d) => d.id === selectedDuration);

    const totalAmount = calculateTotalAmount();

    return {
      category: boutiqueRoot?._id || selectedCategory,
      categorie: boutiqueRoot?._id || selectedCategory,
      categorySlug: boutiqueRoot?.slug || 'boutiques',
      subCategory: currentActivityObj?.slug || boutiqueRoot?.slug || 'boutiques',
      articleType: '',
      plan: selectedPlan,
      planData: selectedPlanData,
      duree: selectedDuration,
      dureeData: durationData,
      montant: totalAmount,
      isFree: isFreePlan,
      expirationDate: expirationDate,
    };
  };

  const handleConfirm = () => {
    if (typeof onSelect !== 'function' || !isComplete) return;
    onSelect(getSelectionData());
  };

  return (
    <div className="planes-container p-3">
      {/* Étape 1: Catégorie Boutiques (solo texto en <option> + imagen al lado) */}
      <div className="mb-5">
        <div className="d-flex align-items-center mb-3">
          <Badge bg="primary" className="rounded-pill me-2 px-3 py-2">1</Badge>
          <h5 className="mb-0 fw-bold">Catégorie de boutique</h5>
        </div>

        {loadingCategories && !boutiqueRoot ? (
          <div className="d-flex align-items-center gap-2 text-muted py-2">
            <Spinner animation="border" size="sm" variant="primary" />
            <span>Chargement de la catégorie Boutiques...</span>
          </div>
        ) : boutiqueRoot ? (
          <div className="d-flex align-items-center gap-3">
            <div className="p-2 border rounded-3 bg-light d-flex align-items-center justify-content-center">
              <CategoryIconImage
                icon={boutiqueRoot.icon}
                alt={boutiqueRoot.name}
                size={36}
              />
            </div>

            <Form.Select
              size="lg"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setSelectedActivity('');
              }}
              className="category-select"
              style={{ borderRadius: '12px', border: '2px solid #e9ecef' }}
            >
              <option value="">Sélectionnez une catégorie</option>
              <option value={boutiqueRoot._id}>{boutiqueRoot.name}</option>
            </Form.Select>
          </div>
        ) : (
          <div className="alert alert-warning mb-0">
            La catégorie &laquo; Boutiques &raquo; n&apos;a pas été trouvée dans la base de données.
          </div>
        )}
      </div>

      {/* Étape 2: Activités de Boutiques (Nivel 2 con imágenes, Nivel 3 oculto) */}
      {isCategorySelected && hasActivities && (
        <div className="mb-5">
          <div className="d-flex align-items-center mb-3">
            <Badge bg="primary" className="rounded-pill me-2 px-3 py-2">2</Badge>
            <h5 className="mb-0 fw-bold">Activité spécifique de la boutique</h5>
          </div>

          <div className="row g-3">
            {availableActivities.map((activity) => {
              const activityVal = activity.slug || activity._id;
              const isSelected = String(selectedActivity) === String(activityVal);

              return (
                <div key={activity._id || activity.slug} className="col-md-6 col-lg-4">
                  <Card
                    className={`border-0 shadow-sm h-100 ${isSelected ? 'selected border-primary' : ''}`}
                    style={{
                      cursor: 'pointer',
                      borderRadius: '12px',
                      transition: 'all 0.2s ease',
                      border: isSelected ? '2px solid #0d6efd' : '1px solid #e9ecef',
                      backgroundColor: isSelected ? '#f0f7ff' : '#ffffff',
                    }}
                    onClick={() => setSelectedActivity(activityVal)}
                  >
                    <Card.Body className="d-flex align-items-center gap-3 p-3">
                      <CategoryIconImage
                        icon={activity.icon}
                        alt={activity.name}
                        size={38}
                      />
                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-bold text-truncate">{activity.name}</div>
                        {activity.description && (
                          <div className="small text-muted text-truncate">
                            {activity.description}
                          </div>
                        )}
                      </div>
                      {isSelected && (
                        <div className="text-primary flex-shrink-0">
                          <FaCheck size={18} />
                        </div>
                      )}
                    </Card.Body>
                  </Card>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Étape 3: Formule */}
      {isCategorySelected && isActivityValid && (
        <div className="mb-5">
          <div className="d-flex align-items-center mb-3">
            <Badge bg="primary" className="rounded-pill me-2 px-3 py-2">3</Badge>
            <h5 className="mb-0 fw-bold">Choisissez votre formule</h5>
          </div>

          <div className="d-flex gap-3 overflow-auto pb-2" style={{ flexWrap: 'nowrap' }}>
            {PLANS.map((plan) => (
              <Card
                key={plan.id}
                className={`plan-card ${selectedPlan === plan.id ? 'selected' : ''}`}
                style={{
                  minWidth: '260px',
                  borderRadius: '16px',
                  border: selectedPlan === plan.id ? '2px solid #0d6efd' : '1px solid #e9ecef',
                  cursor: 'pointer',
                  position: 'relative',
                }}
                onClick={() => setSelectedPlan(plan.id)}
              >
                {plan.badge && (
                  <Badge
                    bg="warning"
                    text="dark"
                    style={{ position: 'absolute', top: '12px', right: '12px' }}
                  >
                    {plan.badge}
                  </Badge>
                )}
                <Card.Body className="p-3 text-center">
                  <div style={{ fontSize: '2.75rem' }}>{plan.icon}</div>
                  <h6 className="fw-bold mt-2 mb-1">{plan.name}</h6>
                  {plan.price === 0 ? (
                    <Badge bg="success" className="mb-2">GRATUIT</Badge>
                  ) : (
                    <div className="mb-2">
                      <span className="h5 fw-bold text-primary">
                        {plan.price.toLocaleString()} DA
                      </span>
                      <span className="text-muted small">/{plan.period}</span>
                    </div>
                  )}
                  <ul className="list-unstyled small text-start mt-2">
                    {plan.features.slice(0, 3).map((f, i) => (
                      <li key={i} className="mb-1">
                        <FaCheck className="text-success me-1" size={12} /> {f}
                      </li>
                    ))}
                  </ul>
                </Card.Body>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Étape 4: Durée */}
      {isCategorySelected && isActivityValid && selectedPlan && (
        <div className="mb-5">
          <div className="d-flex align-items-center mb-3">
            <Badge bg="primary" className="rounded-pill me-2 px-3 py-2">4</Badge>
            <h5 className="mb-0 fw-bold">Durée d&apos;abonnement</h5>
          </div>

          <div className="d-flex gap-3 flex-wrap">
            {(isFreePlan ? freeDurations : paidDurations).map((duration) => {
              const isSelected = selectedDuration === duration.id;
              const amount = !isFreePlan ? calculateTotalAmount() : 0;

              return (
                <div
                  key={duration.id}
                  className={`border rounded-3 text-center p-3 ${
                    isSelected ? 'bg-primary text-white border-primary' : 'bg-white'
                  }`}
                  style={{ flex: '1', minWidth: '110px', cursor: 'pointer' }}
                  onClick={() => setSelectedDuration(duration.id)}
                >
                  <FaClock className={isSelected ? 'text-white' : 'text-muted'} size={20} />
                  <div className="fw-bold mt-1">{duration.name}</div>
                  {!isFreePlan && duration.discount > 0 && (
                    <small className={isSelected ? 'text-white-50' : 'text-success'}>
                      -{duration.discount}%
                    </small>
                  )}
                  {duration.bonus && (
                    <Badge bg="warning" text="dark" className="mt-1 d-block" style={{ fontSize: '0.65rem' }}>
                      <FaGift className="me-1" size={10} /> {duration.bonus}
                    </Badge>
                  )}
                  {!isFreePlan && isSelected && (
                    <div className="mt-2 small fw-bold">{amount.toLocaleString()} DA</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Étape 5: Date d'expiration */}
      {isCategorySelected && isActivityValid && selectedPlan && selectedDuration && (
        <div className="mb-5">
          <div className="d-flex align-items-center mb-3">
            <Badge bg="info" className="rounded-pill me-2 px-3 py-2">5</Badge>
            <h5 className="mb-0 fw-bold">Date d&apos;expiration</h5>
          </div>
          <Card className="border-0 bg-light">
            <Card.Body className="d-flex align-items-center justify-content-between">
              <div>
                <FaCalendarAlt className="text-primary me-2" size={24} />
                <span className="fw-bold">Votre boutique expirera le :</span>
              </div>
              <div className="h5 mb-0 text-primary fw-bold">
                {expirationDate || 'Non définie'}
              </div>
            </Card.Body>
          </Card>
        </div>
      )}

      {/* Résumé et confirmation */}
      {isComplete && (
        <div className="mt-4">
          <div className="p-4 rounded-4 bg-light border mb-4">
            <h6 className="fw-bold mb-3">📋 Résumé de votre sélection</h6>
            <div className="row g-2">
              <div className="col-md-6">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <span className="text-muted">Catégorie:</span>
                  <span className="fw-bold d-flex align-items-center gap-2">
                    <CategoryIconImage icon={boutiqueRoot?.icon} alt={boutiqueRoot?.name} size={20} />
                    {boutiqueRoot?.name}
                  </span>
                </div>
                {currentActivityObj && (
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <span className="text-muted">Activité:</span>
                    <span className="fw-bold d-flex align-items-center gap-2">
                      <CategoryIconImage
                        icon={currentActivityObj.icon}
                        alt={currentActivityObj.name}
                        size={20}
                      />
                      {currentActivityObj.name}
                    </span>
                  </div>
                )}
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted">Formule:</span>
                  <Badge bg={PLANS.find((p) => p.id === selectedPlan)?.color || 'primary'}>
                    {PLANS.find((p) => p.id === selectedPlan)?.name}
                  </Badge>
                </div>
              </div>
              <div className="col-md-6">
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted">Durée:</span>
                  <span className="fw-bold">
                    {isFreePlan
                      ? freeDurations.find((d) => d.id === selectedDuration)?.name
                      : paidDurations.find((d) => d.id === selectedDuration)?.name}
                  </span>
                </div>
                <div className="d-flex justify-content-between mb-2">
                  <span className="text-muted">Expiration:</span>
                  <span className="fw-bold text-primary">{expirationDate}</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-muted">Total TTC:</span>
                  <span className="h5 fw-bold text-success mb-0">
                    {isFreePlan ? 'GRATUIT' : `${calculateTotalAmount().toLocaleString()} DA`}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <Button
            variant="success"
            size="lg"
            className="w-100 py-3 fw-bold"
            onClick={handleConfirm}
            style={{ borderRadius: '12px', fontSize: '1.1rem' }}
          >
            <FaCheck className="me-2" size={18} /> Confirmer ma sélection
          </Button>
          <p className="text-muted text-center mt-3 small">
            <FaStore className="me-1" /> Vous pourrez modifier ces informations plus tard
          </p>
        </div>
      )}
    </div>
  );
};

export default Planes;