// 📂 components/CATEGORIES/camposComun/camposComunField.js
import React from 'react';

// 📝 Campos básicos
import TitleField from './TitleField';
import ReferenceField from './ReferenceField';
import DescriptionField from './DescriptionField';

// 🏷️ Campos de estado y características
import EtatField from './EtatField';
import TailleField from './TailleField';
import CouleurField from './CouleurField';
import QuantiteField from './QuantiteField';

// 💰 Campos de precio y negociación
import PriceField from './PriceField';
import TypeOffreField from './TypeOffreField';
import EchangeField from './EchangeField';

// 📍 Campos de localización
import WilayaField from './WilayaField';
import CommuneField from './CommuneField';
import AdresseField from './AdresseField';

// 📞 Campos de contacto
import TelephoneField from './TelephoneField';
import EmailField from './EmailField';

// 🚚 Campos de entrega
import LivraisonField from './LivraisonFileld';
import Unite from './UniteField';

// ============================================================
// 📖 DICCIONARIO DE LABELS (ampliado)
// ============================================================
const DEFAULT_LABELS = {
  // 📝 Básicos
  title: '📝 Titre',
  reference: '🏷️ Référence',
  description: '📄 Description',

  // 🏷️ Estado y características
  etat: '🔧 État',
  taille: '📏 Taille',
  tailleChaussure: '👟 Taille chaussure',
  tailleVetement: '👕 Taille vêtement',
  tailleVetementSport: '👕 Taille vêtement',
  tailleVelo: '🚲 Taille du cadre',
  tailleRoue: '⚙️ Taille des roues',
  couleur: '🎨 Couleur',
  matiere: '🧵 Matière',
  quantite: '📦 Quantité',
  poids: '⚖️ Poids',
  poidsMax: '⚖️ Poids maximum',
  puissance: '⚡ Puissance',
  vitesseMax: '💨 Vitesse maximale',
  autonomie: '🔋 Autonomie',
  capacite: '📊 Capacité',
  garantie: '🛡️ Garantie',
  kilometrage: '🛣️ Kilométrage',
  annee: '📅 Année',

  // ⚽ Sports
  typeSport: '⚽ Type de sport',
  typeEquipement: "🎒 Type d'équipement",
  typeEquipementFitness: "🏋️ Type d'équipement",
  typeEquipementCombat: "🥊 Type d'équipement",
  typeEquipementNatation: "🏊 Type d'équipement",
  typeSemelle: '👟 Type de semelle',
  typeRaquette: '🎾 Type de raquette',
  typeAccessoire: "🎒 Type d'accessoire",
  typeAppareil: "🏃 Type d'appareil",
  typeLunette: '🥽 Type de lunettes',
  typeVelo: '🚲 Type de vélo',
  typeProduitFootball: '⚽ Type de produit',

  // 💰 Precio
  prix: '💰 Prix',
  price: '💰 Prix',
  unitePrix: '💵 Unité de prix',
  unite: '💵 Unité',
  typeOffre: "🏷️ Type d'offre",
  echange: '🔄 Échange',
  grossdetail: '📊 Gros / Détail',

  // 📍 Localización
  wilaya: '📍 Wilaya',
  commune: '🏘️ Commune',
  adresse: '🏠 Adresse',

  // 📞 Contacto
  telephone: '📞 Téléphone',
  phone: '📞 Téléphone',
  email: '📧 Email',

  // 🚚 Entrega
  livraison: '🚚 Livraison',

  // 🏠 Inmobiliaria
  surface: '📐 Surface',
  nombreChambres: '🛏️ Nombre de chambres',
  etage: '🏢 Étage',
  meuble: '🪑 Meublé'
};

// ============================================================
// 🔧 getDefaultLabel — NUNCA devuelve undefined
// ============================================================
const getDefaultLabel = (fieldName) => {
  // ✅ Guard 1: fieldName debe ser string válido
  if (!fieldName || typeof fieldName !== 'string') {
    return 'Information';
  }

  // ✅ Guard 2: diccionario
  if (DEFAULT_LABELS[fieldName]) {
    return DEFAULT_LABELS[fieldName];
  }

  // ✅ Guard 3: humanización automática como último recurso
  try {
    return fieldName
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (str) => str.toUpperCase())
      .trim() || 'Information';
  } catch (e) {
    return 'Information';
  }
};

// ============================================================
// 🎨 SELECTS PREDEFINIDOS
// ============================================================
const SELECT_OPTIONS = {
  couleur: [
    { value: 'Noir', label: '⚫ Noir' },
    { value: 'Blanc', label: '⚪ Blanc' },
    { value: 'Rouge', label: '🔴 Rouge' },
    { value: 'Bleu', label: '🔵 Bleu' },
    { value: 'Vert', label: '🟢 Vert' },
    { value: 'Jaune', label: '🟡 Jaune' },
    { value: 'Gris', label: '⚙️ Gris' },
    { value: 'Marron', label: '🟤 Marron' },
    { value: 'Rose', label: '🌸 Rose' },
    { value: 'Autre', label: '🏷️ Autre' }
  ],
  matiere: [
    { value: 'Coton', label: 'Coton' },
    { value: 'Polyester', label: 'Polyester' },
    { value: 'Cuir', label: 'Cuir' },
    { value: 'Synthétique', label: 'Synthétique' },
    { value: 'Caoutchouc', label: 'Caoutchouc' },
    { value: 'Métal', label: 'Métal' },
    { value: 'Plastique', label: 'Plastique' },
    { value: 'Bois', label: 'Bois' },
    { value: 'Verre', label: 'Verre' },
    { value: 'Autre', label: 'Autre' }
  ],
  typeSemelle: [
    { value: 'Crampons', label: 'Crampons' },
    { value: 'Moulés', label: 'Moulés' },
    { value: 'Plats', label: 'Plats' },
    { value: 'Autre', label: 'Autre' }
  ],
  typeRaquette: [
    { value: 'Tennis', label: '🎾 Tennis' },
    { value: 'Tennis de table', label: '🏓 Tennis de table' },
    { value: 'Badminton', label: '🏸 Badminton' },
    { value: 'Squash', label: '🎾 Squash' },
    { value: 'Padel', label: '🎾 Padel' }
  ],
  typeSport: [
    { value: 'Football', label: '⚽ Football' },
    { value: 'Basketball', label: '🏀 Basketball' },
    { value: 'Tennis', label: '🎾 Tennis' },
    { value: 'Natation', label: '🏊 Natation' },
    { value: 'Course', label: '🏃 Course' },
    { value: 'Autre', label: 'Autre' }
  ],
  typeEquipement: [
    { value: 'Ballon', label: '⚽ Ballon' },
    { value: 'Filet', label: '🥅 Filet' },
    { value: 'Raquette', label: '🎾 Raquette' },
    { value: 'Protection', label: '🛡️ Protection' },
    { value: 'Sac', label: '🎒 Sac' },
    { value: 'Autre', label: 'Autre' }
  ],
  typeAccessoire: [
    { value: 'Protection', label: '🛡️ Protection' },
    { value: 'Transport', label: '🎒 Transport' },
    { value: 'Entretien', label: '🧽 Entretien' },
    { value: 'Autre', label: 'Autre' }
  ],
  typeAppareil: [
    { value: 'Vélo', label: '🚴 Vélo' },
    { value: 'Rameur', label: '🚣 Rameur' },
    { value: 'Tapis', label: '🏃 Tapis' },
    { value: 'Autre', label: 'Autre' }
  ],
  typeLunette: [
    { value: 'Natation', label: '🥽 Natation' },
    { value: 'Ski', label: '🎿 Ski' },
    { value: 'Soleil', label: '🕶️ Soleil' },
    { value: 'Autre', label: 'Autre' }
  ]
};

// ============================================================
// 🔢 CAMPOS NUMÉRICOS
// ============================================================
const NUMERIC_FIELDS = [
  'taille', 'poids', 'poidsMax', 'puissance', 'vitesseMax',
  'autonomie', 'capacite', 'garantie', 'tailleRoue', 'kilometrage',
  'annee', 'nombreChambres', 'surface', 'etage', 'capaciteKg',
  'quantite', 'nombre', 'age', 'duree'
];

// ============================================================
// 🎯 RENDER PRINCIPAL
// ============================================================
export const renderCommonField = (fieldName, props) => {
  // ============================================================
  // ✅ GUARD 1: fieldName debe ser string válido
  // ============================================================
  const safeFieldName =
    typeof fieldName === 'string' && fieldName.trim() ? fieldName.trim() : '';

  if (!safeFieldName) {
    console.error('❌ renderCommonField: fieldName inválido →', fieldName);
    return null;
  }

  const {
    postData = {},
    handleChangeInput,
    isRTL = false,
    t = (key, fallback) => fallback,
    mainCategory,
    subCategory,
    fieldConfig = {},
    wilayasData = [],
    communesList = [],
    selectedWilaya = null,
    onWilayaChange = null
  } = props;

  // ============================================================
  // ✅ GUARD 2: config con spread PRIMERO (no sobreescribe el label)
  // ============================================================
  const config = {
    ...fieldConfig,
    name: fieldConfig.name || safeFieldName,
    label: fieldConfig.label || getDefaultLabel(safeFieldName),
    required: fieldConfig.required || false,
    disabled: fieldConfig.disabled || false
  };

  // ============================================================
  // ✅ GUARD 3: safeLabel SIEMPRE string
  // ============================================================
  const safeLabel = String(config.label || 'Information');

  // ============================================================
  // ✅ GUARD 4: safeValue SIEMPRE string
  // ============================================================
  const rawValue =
    postData?.[config.name] ?? postData?.[safeFieldName] ?? '';
  const safeValue =
    typeof rawValue === 'string' ? rawValue : String(rawValue || '');

  // ============================================================
  // MAPEO DE COMPONENTES DEDICADOS
  // ============================================================
  const fieldComponents = {
    title: (
      <TitleField
        key="title"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
      />
    ),
    reference: (
      <ReferenceField
        key="reference"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
      />
    ),
    description: (
      <DescriptionField
        key="description"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        isRTL={isRTL}
        t={t}
      />
    ),
    etat: (
      <EtatField
        key="etat"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        isRTL={isRTL}
        t={t}
      />
    ),
    taille: (
      <TailleField
        key="taille"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        isRTL={isRTL}
        t={t}
      />
    ),
    couleur: (
      <CouleurField
        key="couleur"
        mainCategory={mainCategory}
        subCategory={subCategory}
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        isRTL={isRTL}
        t={t}
      />
    ),
    quantite: (
      <QuantiteField
        key="quantite"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
      />
    ),
    prix: (
      <PriceField
        key="prix"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
      />
    ),
    unitePrix: (
      <Unite
        key="unitePrix"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
      />
    ),
    typeOffre: (
      <TypeOffreField
        key="typeOffre"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
      />
    ),
    echange: (
      <EchangeField
        key="echange"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
      />
    ),
    wilaya: (
      <WilayaField
        key="wilaya"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        onWilayaChange={onWilayaChange}
        wilayasData={wilayasData}
      />
    ),
    commune: (
      <CommuneField
        key="commune"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        communes={communesList}
        wilayaSelected={selectedWilaya}
      />
    ),
    adresse: (
      <AdresseField
        key="adresse"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        isRTL={isRTL}
        t={t}
      />
    ),
    telephone: (
      <TelephoneField
        key="telephone"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        isRTL={isRTL}
        t={t}
      />
    ),
    email: (
      <EmailField
        key="email"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        isRTL={isRTL}
        t={t}
      />
    ),
    livraison: (
      <LivraisonField
        key="livraison"
        postData={postData}
        handleChangeInput={handleChangeInput}
        name={config.name}
        label={config.label}
        required={config.required}
        disabled={config.disabled}
        isRTL={isRTL}
        t={t}
      />
    )
  };

  const FieldComponent = fieldComponents[safeFieldName];

  // ============================================================
  // FALLBACK BLINDADO (nunca crashea)
  // ============================================================
  if (!FieldComponent) {
    console.warn(
      `⚠️ Campo "${safeFieldName}" sin componente dedicado → fallback genérico`
    );

    // ✅ safePlaceholder SIN riesgo de .toLowerCase() sobre undefined
    const safePlaceholder = `Entrez ${safeLabel
      .replace(/^[^\w]+\s*/, '')
      .toLowerCase()}`;

    // ✅ SELECT predefinido
    if (SELECT_OPTIONS[safeFieldName]) {
      return (
        <div className="mb-3">
          <label htmlFor={config.name} className="form-label fw-bold">
            {safeLabel}
            {config.required && <span className="text-danger"> *</span>}
          </label>
          <select
            id={config.name}
            name={config.name}
            value={safeValue}
            onChange={handleChangeInput}
            required={config.required}
            disabled={config.disabled}
            className="form-select form-select-lg"
          >
            <option value="">Sélectionner...</option>
            {SELECT_OPTIONS[safeFieldName].map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      );
    }

    // ✅ INPUT numérico o texto
    const isNumeric = NUMERIC_FIELDS.includes(safeFieldName);

    return (
      <div className="mb-3">
        <label htmlFor={config.name} className="form-label fw-bold">
          {safeLabel}
          {config.required && <span className="text-danger"> *</span>}
        </label>
        <input
          type={isNumeric ? 'number' : 'text'}
          id={config.name}
          name={config.name}
          value={safeValue}
          onChange={handleChangeInput}
          required={config.required}
          disabled={config.disabled}
          className="form-control form-control-lg"
          placeholder={safePlaceholder}
          dir={isRTL ? 'rtl' : 'ltr'}
          {...(isNumeric ? { min: 0 } : {})}
        />
      </div>
    );
  }

  return FieldComponent;
};

// ============================================================
// 📋 EXPORTS ADICIONALES
// ============================================================
export const ALL_COMMON_FIELDS = [
  'title',
  'reference',
  'description',
  'etat',
  'taille',
  'couleur',
  'quantite',
  'prix',
  'unitePrix',
  'typeOffre',
  'echange',
  'wilaya',
  'commune',
  'adresse',
  'telephone',
  'email',
  'livraison'
];

export const REQUIRED_COMMON_FIELDS = [
  'title',
  'description',
  'etat',
  'prix',
  'wilaya',
  'commune',
  'telephone'
];

export const GROUPED_COMMON_FIELDS = {
  informations: ['title', 'reference', 'description'],
  caracteristiques: ['etat', 'taille', 'couleur', 'quantite'],
  prix: ['prix', 'unitePrix', 'typeOffre', 'echange'],
  localisation: ['wilaya', 'commune', 'adresse'],
  contact: ['telephone', 'email'],
  livraison: ['livraison']
};

export const renderMultipleCommonFields = (fieldNames, props) => {
  return fieldNames.map((fieldName) => (
    <div key={fieldName} className="mb-3">
      {renderCommonField(fieldName, props)}
    </div>
  ));
};

const CamposComunField = ({ fieldName, ...props }) => {
  return renderCommonField(fieldName, props);
};

export default CamposComunField;