// models/BoutiqueProduct.js - VERSIÓN LIMPIA + MÉTRICAS
const mongoose = require('mongoose');

const boutiqueProductSchema = new mongoose.Schema({
  // ============================================================
  // 🔗 RELACIONES
  // ============================================================
  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: true,
    index: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
    index: true,
  },

  // ============================================================
  // 📂 CLASIFICACIÓN
  // ============================================================
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', index: true },
  categorie: { type: String, trim: true, index: true },
  subCategory: { type: String, trim: true, index: true },
  articleType: { type: String, trim: true, index: true },

  // ============================================================
  // 📝 INFORMACIÓN BÁSICA
  // ============================================================
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true },
  reference: { type: String, trim: true, default: '' }, // SKU interno
  tags: [{ type: String, trim: true }],                 // Para búsqueda

  // ============================================================
  // 💰 PRECIO E INVENTARIO
  // ============================================================
  price: { type: Number, default: 0, min: 0 },
  oldPrice: { type: Number, default: 0, min: 0 },       // Precio antes de descuento
  stock: { type: Number, default: 1, min: 0 },
  unite: { type: String, default: 'unité' },            // 'kg', 'litre', 'paquet'
  minOrder: { type: Number, default: 1, min: 1 },       // Pedido mínimo

  // ============================================================
  // 🖼️ IMÁGENES
  // ============================================================
  images: [
    {
      url: String,
      public_id: String,
      isMain: { type: Boolean, default: false },
    },
  ],

  // ============================================================
  // 🏷️ ESTADO DEL PRODUCTO
  // ============================================================
  etat: {
    type: String,
    enum: ['neuf', 'comme-neuf', 'bon-etat', 'correct'],
    default: 'neuf',
  },

  // ============================================================
  // 🎨 CAMPOS DINÁMICOS POR CATEGORÍA
  // ============================================================
  categorySpecificData: { type: mongoose.Schema.Types.Mixed, default: {} },

  // ============================================================
  // 📊 MÉTRICAS E INTERACCIÓN
  // ============================================================
  views: { type: Number, default: 0 },
  sales: { type: Number, default: 0 },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'user' }],
  rating: { type: Number, default: 0, min: 0, max: 5 },
  totalReviews: { type: Number, default: 0 },

  // ============================================================
  // 🛡️ MODERACIÓN Y VISIBILIDAD
  // ============================================================
  isActive: { type: Boolean, default: true },
  pendiente: { type: Boolean, default: true, index: true },
  isFeatured: { type: Boolean, default: false, index: true },
  isPromoted: { type: Boolean, default: false, index: true },
}, { timestamps: true });

// ============================================================
// 📇 ÍNDICES
// ============================================================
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