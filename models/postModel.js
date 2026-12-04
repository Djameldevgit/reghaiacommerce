const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "user",
      required: true,
      index: true
    }, // Autor del anuncio particular (sin carrito; usa teléfono, WhatsApp o chat)

    categorie: {
      type: String,
      required: true,
      trim: true,
      index: true
    }, // Categoría en texto/slug del anuncio particular

    subCategory: {
      type: String,
      required: true,
      trim: true,
      index: true
    }, // Subcategoría del anuncio particular

    articleType: {
      type: String,
      trim: true,
      index: true
    }, // Tipo específico de artículo publicado

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true
    }, // Referencia real a la categoría para filtros y reglas de publicación

    likes: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "user"
    }], // Usuarios que dieron like al anuncio

    comments: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "comment"
    }], // Comentarios en el anuncio

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150
    }, // Título del anuncio particular

    description: {
      type: String,
      trim: true,
      maxlength: 3000
    }, // Descripción detallada del artículo, inmueble o vehículo

    price: {
      type: Number,
      default: 0,
      min: 0,
      max: 1000000000
    }, // Precio orientativo o de venta en DZD

    etat: String, // Estado del artículo (ej. neuf, occasion)

    wilaya: {
      type: String,
      index: true
    }, // Wilaya donde se encuentra el artículo o bien

    commune: String, // Comuna o localidad cercana

    address: String, // Dirección o punto de referencia aproximado

    phone: String, // Teléfono de contacto directo del vendedor particular

    email: {
      type: String,
      lowercase: true
    }, // Correo de contacto opcional

    categorySpecificData: {
      type: mongoose.Schema.Types.Mixed,
      default: {}
    }, // Campos dinámicos según categoría (ej. metros cuadrados, año de coche, kilometraje)

    images: [
      {
        url: String,
        public_id: String
      }
    ], // Imágenes del anuncio en Cloudinary

    views: {
      type: Number,
      default: 0
    }, // Contador de visualizaciones del anuncio

    score: {
      type: Number,
      default: 0,
      index: true
    }, // Puntuación calculada para ordenar anuncios relevantes o populares

    lastInteractionAt: {
      type: Date,
      default: Date.now,
      index: true
    }, // Última interacción o subida para ordenar frescura

    expiresAt: {
      type: Date,
      default: null,
      index: true
    }, // Fecha de caducidad opcional del anuncio; el Cron Job puede archivar o avisar al vencer

    isPromoted: {
      type: Boolean,
      default: false,
      index: true
    }, // Indica si el post tiene destacado/publicidad activa pagada vía Chargily

    promotedUntil: {
      type: Date,
      default: null,
      index: true
    }, // Fecha en que termina el destacado del post; el Cron Job lo desactiva automáticamente

    slug: {
      type: String,
      unique: true,
      index: true
    }, // URL amigable para compartir y posicionar el anuncio

    pendiente: {
      type: Boolean,
      default: true,
      index: true
    }, // Indica si el anuncio está pendiente de aprobación por moderación/admin

    isActive: {
      type: Boolean,
      default: true,
      index: true
    } // Indica si el post está visible y activo en la plataforma
  },
  {
    timestamps: true
  }
);

postSchema.methods.calculateScore = function () {
  const views = this.views || 0;
  const likes = this.likes.length || 0;
  const freshness = (Date.now() - this.createdAt) / (1000 * 60 * 60 * 24);
  return (likes * 3) + (views * 0.5) - freshness;
};

postSchema.index({ pendiente: 1, isActive: 1, createdAt: -1 });
postSchema.index({ pendiente: 1, createdAt: -1 });
postSchema.index({ category: 1, pendiente: 1, createdAt: -1 });
postSchema.index({ user: 1, pendiente: 1, createdAt: -1 });
postSchema.index({ pendiente: 1, createdAt: -1 });
postSchema.index({ category: 1, wilaya: 1, pendiente: 1 });
postSchema.index({ pendiente: 1, score: -1 });
postSchema.index({ pendiente: 1, price: 1, category: 1 });
postSchema.index({ title: "text", description: "text", categorie: "text", subCategory: "text" });
postSchema.index({ category: 1, createdAt: -1 });
postSchema.index({ wilaya: 1, category: 1 });
postSchema.index({ categorie: 1, subCategory: 1 });
postSchema.index({ score: -1, createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);