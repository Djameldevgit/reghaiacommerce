const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BoutiqueProduct',
    required: true
  }, // Producto de boutique añadido al carrito

  boutique: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Boutique',
    required: true,
    index: true
  }, // Boutique dueña del producto para agrupar pedidos por tienda

  quantity: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  }, // Cantidad solicitada por el comprador

  unitPrice: {
    type: Number,
    required: true,
    min: 0
  }, // Precio unitario snapshot al agregar para cálculo rápido

  selectedVariant: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  } // Variante elegida si aplica (ej. talla, color, presentación)
}, { _id: true });

const cartSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'user',
    required: true,
    unique: true,
    index: true
  }, // Usuario comprador dueño del carrito

  items: [cartItemSchema], // Lista de productos de boutiques agregados por el usuario

  totalPrice: {
    type: Number,
    default: 0,
    min: 0
  }, // Total general calculado en servidor para mostrar rápido en el badge/resumen

  updatedAt: {
    type: Date,
    default: Date.now,
    index: true
  } // Última actividad del carrito; útil para limpiar carritos abandonados con Cron Job
}, {
  timestamps: true
});

module.exports = mongoose.model('Cart', cartSchema);