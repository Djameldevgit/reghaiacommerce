const mongoose = require('mongoose');

const boutiqueSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
    index: true
  }, // Dueño de la boutique; enlaza la tienda con su cuenta de usuario

  subCategory: {
    type: String,
    required: true,
    trim: true,
    index: true
  }, // Subcategoría principal de la tienda en formato texto/slug

  articleType: {
    type: String,
    trim: true,
    index: true
  }, // Tipo específico de artículo o actividad dentro de la subcategoría

  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    required: true,
    index: true
  }, // Referencia real a la categoría para filtros y reglas de negocio (carrito vs contacto)

  nom_boutique: {
    type: String,
    required: true,
    trim: true
  }, // Nombre comercial visible de la boutique

  domaine_boutique: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  }, // Identificador único de URL/subdominio de la tienda

  slug: {
    type: String,
    unique: true,
    index: true
  }, // Slug amigable para SEO y rutas de la boutique

  slogan_boutique: String, // Frase corta o lema promocional de la tienda

  description_boutique: {
    type: String,
    default: 'Description de la boutique'
  }, // Descripción detallada de lo que vende la boutique

  images: [
    {
      url: String,
      public_id: String
    }
  ], // Galería o logotipo/portada en Cloudinary (permite limpiar con public_id en Cron Job)

  plan: {
    type: String,
    enum: ['gratuit', 'basique', 'premium', 'entreprise'],
    default: 'gratuit',
    index: true
  }, // Plan actual de la boutique; define límites de productos, fotos, videos y destacados

  duree_abonnement: {
    type: String,
    enum: ['illimite', '1mois', '3mois', '6mois', '1an'],
    default: 'illimite'
  }, // Duración contratada del plan ('illimite' para plan gratuito)

  date_debut: {
    type: Date,
    default: Date.now
  }, // Fecha en que inicia o se renueva el plan activo

  date_fin: {
    type: Date,
    default: null,
    index: true
  }, // Fecha de vencimiento del plan; el Cron Job la revisa para degradar si expiró

  proprietaire: {
    nom: String,
    email: String,
    telephone: String,
    wilaya: String,
    adresse: String
  }, // Datos de contacto y ubicación física/local del responsable de la tienda

  reseaux_sociaux: {
    facebook: String,
    instagram: String,
    tiktok: String,
    whatsapp: String,
    website: String
  }, // Enlaces directos y WhatsApp para contacto rápido con clientes

  couleur_theme: {
    type: String,
    default: '#2563eb'
  }, // Color principal de personalización visual de la página de la boutique

  followers: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    default: []
  }], // Usuarios que siguen la boutique para recibir novedades

  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    default: []
  }], // Usuarios que marcaron "me gusta" en la boutique

  views: {
    type: Number,
    default: 0
  }, // Contador total de visitas sin arrays pesados que saturen el documento

  stats: {
    produits: { type: Number, default: 0 },
    notes: { type: Number, default: 0 },
    avis: { type: Number, default: 0 },
    vues: { type: Number, default: 0 }
  }, // Métricas resumidas para mostrar en el panel del vendedor y ficha pública

  logopordefecto: {
    type: String,
    default: 'https://res.cloudinary.com/dfjipgj2o/image/upload/v1777252420/tassili8_cqqk5n.png'
  }, // Imagen por defecto si el vendedor aún no sube logo

  header_images: [
    {
      url: String,
      public_id: String
    }
  ], // Imágenes de cabecera o banner de la boutique

  paymentMethods: {
    cod: { type: Boolean, default: true }, // Activa o desactiva pago contra entrega (COD) en el carrito de la tienda
    ccp: {
      enabled: { type: Boolean, default: false }, // Permite mostrar CCP/BaridiMob al comprar en el carrito
      accountNumber: { type: String, default: '' }, // Número de cuenta CCP del vendedor
      rip: { type: String, default: '' }, // RIP de 20 dígitos para transferencias BaridiMob/CCP
      holderName: { type: String, default: '' } // Nombre del titular de la cuenta CCP/RIP
    }
  }, // Métodos de cobro directos del vendedor cuando el cliente compra desde el carrito

  deliveryZones: [{
    commune: { type: String, trim: true }, // Comuna o zona de reparto local (ej. Réghaïa, Aïn Taya)
    fee: { type: Number, default: 0, min: 0 } // Tarifa de envío en DZD (0 para envío gratis)
  }], // Zonas y tarifas de entrega configuradas para el checkout del carrito

  isActive: {
    type: Boolean,
    default: false,
    index: true
  }, // Indica si la boutique está activa y visible al público

  unpaidExpiresAt: {
    type: Date,
    default: null,
    index: true
  }, // Fecha límite para completar el pago en Chargily; si vence en 'pending', el Cron Job la limpia

  comments: [{ type: mongoose.Types.ObjectId, ref: 'comment' }], // Comentarios o reseñas asociadas a la boutique

  pendiente: {
    type: Boolean,
    default: true,
    index: true
  }, // Control de moderación/aprobación de la tienda

  paymentStatus: {
    type: String,
    enum: ['free', 'pending', 'paid', 'expired'],
    default: 'free',
    index: true
  }, // Estado del cobro con Chargily o activación manual para saber si pagó o abandonó

  lastCheckoutId: {
    type: String,
    default: null,
    index: true
  }, // ID de la última sesión/checkout de Chargily para idempotencia del webhook

  carouselFeaturedUntil: {
    type: Date,
    default: null,
    index: true
  } // Fecha hasta la cual la boutique aparece destacada en el carrusel; el Cron Job la apaga al vencer
}, {
  timestamps: true
});

boutiqueSchema.index({ pendiente: 1, isActive: 1, createdAt: -1 });
boutiqueSchema.index({ subCategory: 1, pendiente: 1, isActive: 1 });
boutiqueSchema.index({ category: 1, pendiente: 1, isActive: 1 });
boutiqueSchema.index({ user: 1, pendiente: 1 });
boutiqueSchema.index({ 'proprietaire.wilaya': 1, pendiente: 1 });
boutiqueSchema.index({ slug: 1, pendiente: 1 });

module.exports = mongoose.model('Boutique', boutiqueSchema);