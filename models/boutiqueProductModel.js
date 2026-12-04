const mongoose = require('mongoose');

const boutiqueProductSchema = new mongoose.Schema({
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: true,
    index: true,
  }, // Boutique dueña del producto; habilita el carrito si la categoría lo permite

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
    index: true,
  }, // Usuario vendedor propietario del producto

  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Category',
    index: true
  }, // Categoría principal para determinar si el producto usa carrito o contacto directo

  categorie: {
    type: String,
    trim: true,
    index: true
  }, // Nombre/slug de categoría para consultas rápidas y filtros

  subCategory: {
    type: String,
    trim: true,
    index: true
  }, // Subcategoría del producto

  articleType: {
    type: String,
    trim: true,
    index: true
  }, // Tipo concreto de artículo dentro de la subcategoría

  title: {
    type: String,
    required: true,
    trim: true
  }, // Título visible del producto en tienda, búsqueda y carrito

  description: {
    type: String,
    required: true
  }, // Descripción detallada de características, tallas, uso o condiciones

  reference: {
    type: String,
    trim: true,
    default: ''
  }, // Código SKU interno del vendedor para identificar el artículo en pedidos

  tags: [{
    type: String,
    trim: true
  }], // Etiquetas clave para mejorar la búsqueda interna

  price: {
    type: Number,
    default: 0,
    min: 0
  }, // Precio unitario actual en DZD usado en la ficha y en el cálculo del carrito

  oldPrice: {
    type: Number,
    default: 0,
    min: 0
  }, // Precio anterior para mostrar rebaja o promoción

  stock: {
    type: Number,
    default: 1,
    min: 0
  }, // Cantidad disponible; al llegar a 0 se bloquea o marca agotado en el carrito

  unite: {
    type: String,
    default: 'unité'
  }, // Unidad de venta ('unité', 'kg', 'litre', 'paquet') mostrada en producto y carrito

  minOrder: {
    type: Number,
    default: 1,
    min: 1
  }, // Cantidad mínima que el comprador debe añadir al carrito

  allowCart: {
    type: Boolean,
    default: true,
    index: true
  }, // Permite activar/desactivar el carrito por producto (útil para ocultar carrito en inmuebles/vehículos)

  images: [
    {
      url: String,
      public_id: String,
      isMain: { type: Boolean, default: false },
    },
  ], // Fotos del producto en Cloudinary; su cantidad puede limitarse según el plan de la boutique

  etat: {
    type: String,
    enum: ['neuf', 'comme-neuf', 'bon-etat', 'correct'],
    default: 'neuf',
  }, // Estado físico del artículo

  categorySpecificData: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  }, // Atributos extra según categoría (ej. talla, color, capacidad, modelo)

  views: {
    type: Number,
    default: 0
  }, // Número de veces que se ha visto el producto

  sales: {
    type: Number,
    default: 0
  }, // Unidades vendidas confirmadas para ordenar por popularidad

  likes: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user'
  }], // Usuarios que guardaron o dieron like al producto

  rating: {
    type: Number,
    default: 0,
    min: 0,
    max: 5
  }, // Calificación promedio del producto

  totalReviews: {
    type: Number,
    default: 0
  }, // Total de reseñas recibidas

  isActive: {
    type: Boolean,
    default: true
  }, // Controla si el producto se muestra; el Cron Job lo pone en false si excede el plan al vencer

  hiddenByPlanDowngrade: {
    type: Boolean,
    default: false,
    index: true
  }, // Marca que este producto se ocultó por bajar de plan (no se borra y puede reactivarse al renovar)

  pendiente: {
    type: Boolean,
    default: true,
    index: true
  }, // Estado de aprobación/moderación del producto

  isFeatured: {
    type: Boolean,
    default: false,
    index: true
  }, // Producto destacado en secciones principales

  isPromoted: {
    type: Boolean,
    default: false,
    index: true
  }, // Indica si el producto tiene una campaña de promoción/destacado activa

  promotedUntil: {
    type: Date,
    default: null,
    index: true
  } // Fecha de fin del destacado pagado; el Cron Job quita isPromoted/isFeatured al vencer
}, { timestamps: true });

boutiqueProductSchema.index({ boutique: 1, pendiente: 1, isActive: 1 });
boutiqueProductSchema.index({ boutique: 1, createdAt: -1 });
boutiqueProductSchema.index({ pendiente: 1, createdAt: -1 });
boutiqueProductSchema.index({ user: 1, pendiente: 1 });
boutiqueProductSchema.index({ user: 1, createdAt: -1 });
boutiqueProductSchema.index({ categorie: 1, pendiente: 1 });
boutiqueProductSchema.index({ price: 1 });
boutiqueProductSchema.index({ views: -1 });
boutiqueProductSchema.index({ sales: -1 });
boutiqueProductSchema.index({ isFeatured: 1, pendiente: 1, isActive: 1 });
boutiqueProductSchema.index({ title: 'text', description: 'text', tags: 'text' });

module.exports = mongoose.model('BoutiqueProduct', boutiqueProductSchema);