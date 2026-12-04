const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    public_id: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const boutiqueSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'category',
      required: true,
    },
    categorie: {
      type: String,
      required: true,
      trim: true,
    },
    subCategory: {
      type: String,
      default: 'boutiques',
      trim: true,
    },
    articleType: {
      type: String,
      default: '',
      trim: true,
    },
    nom_boutique: {
      type: String,
      required: true,
      trim: true,
    },
    domaine_boutique: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    slogan_boutique: {
      type: String,
      default: '',
      trim: true,
    },
    description_boutique: {
      type: String,
      required: true,
      trim: true,
    },
    images: {
      type: [imageSchema],
      default: [],
    },
    header_images: {
      type: [imageSchema],
      default: [],
    },
    plan: {
      type: String,
      enum: ['gratuit', 'basique', 'premium', 'entreprise'],
      default: 'gratuit',
    },
    duree_abonnement: {
      type: String,
      default: '1mois',
    },
    date_debut: {
      type: Date,
      default: Date.now,
    },
    date_fin: {
      type: Date,
      default: null,
    },
    proprietaire: {
      nom: { type: String, default: '', trim: true },
      email: { type: String, default: '', trim: true },
      telephone: { type: String, default: '', trim: true },
      wilaya: { type: String, default: '', trim: true },
      adresse: { type: String, default: '', trim: true },
    },
    paymentMethods: {
      cod: { type: Boolean, default: true },
      ccp: {
        enabled: { type: Boolean, default: false },
        rip: { type: String, default: '', trim: true },
        baridimob: { type: String, default: '', trim: true },
        holderName: { type: String, default: '', trim: true },
      },
    },
    reseaux_sociaux: {
      facebook: { type: String, default: '', trim: true },
      instagram: { type: String, default: '', trim: true },
      tiktok: { type: String, default: '', trim: true },
      whatsapp: { type: String, default: '', trim: true },
      website: { type: String, default: '', trim: true },
    },
    couleur_theme: {
      type: String,
      default: '#2563eb',
      trim: true,
    },
    montant_initial: {
      type: Number,
      default: 0,
    },
    mois_offerts: {
      type: Number,
      default: 0,
    },
    montant_ttc: {
      type: Number,
      default: 0,
    },
    methode_paiement: {
      type: String,
      default: '',
      trim: true,
    },
    client_nom: {
      type: String,
      default: '',
      trim: true,
    },
    client_telephone: {
      type: String,
      default: '',
      trim: true,
    },
    pendiente: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: false,
    },
    views: {
      type: Number,
      default: 0,
    },
    viewHistory: [
      {
        viewerId: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        userAgent: { type: String, default: 'unknown' },
      },
    ],
    followers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
      },
    ],
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'user',
      },
    ],
    stats: {
      produits: { type: Number, default: 0 },
      commandes: { type: Number, default: 0 },
      ventes: { type: Number, default: 0 },
    },
  },
  {
    timestamps: true,
  }
);

const BoutiqueModel = mongoose.models.boutique || mongoose.model('boutique', boutiqueSchema);
if (!mongoose.models.Boutique) {
  mongoose.model('Boutique', boutiqueSchema);
}

module.exports = BoutiqueModel;