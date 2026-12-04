const mongoose = require('mongoose');
const Cart = require('../models/cartModel');
 
const BoutiqueProduct = require('../models/boutiqueProductModel');
const Boutique = require('../models/boutiqueModel');

// Calcula el subtotal general siempre desde los datos guardados en el servidor
const calculateTotal = (items = []) => {
  return items.reduce((sum, item) => sum + (Number(item.unitPrice || 0) * Number(item.quantity || 0)), 0);
};

// Agrupa los ítems por boutique para que el checkout o el frontend sepa qué tiendas hay en el carrito
const groupItemsByBoutique = (items = []) => {
  const groupsMap = new Map();

  for (const item of items) {
    const boutiqueObj = item.boutique && typeof item.boutique === 'object' ? item.boutique : null;
    const boutiqueId = boutiqueObj ? boutiqueObj._id.toString() : item.boutique.toString();

    if (!groupsMap.has(boutiqueId)) {
      groupsMap.set(boutiqueId, {
        boutique: boutiqueObj || boutiqueId,
        items: [],
        subtotal: 0
      });
    }

    const group = groupsMap.get(boutiqueId);
    const lineTotal = Number(item.unitPrice || 0) * Number(item.quantity || 0);
    group.items.push(item);
    group.subtotal += lineTotal;
  }

  return Array.from(groupsMap.values());
};

const carritoCtrl = {
  // ➕ Agregar producto de boutique al carrito (PUT /api/cart/add/:id)
  addToCart: async (req, res) => {
    try {
      const { id: productId } = req.params;
      const requestedQty = Number(req.body.quantity) || 1;
      const selectedVariant = req.body.selectedVariant || null;

      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({ msg: 'ID de producto no válido' });
      }

      if (requestedQty < 1) {
        return res.status(400).json({ msg: 'La cantidad debe ser al menos 1' });
      }

      // 1. Buscar producto de boutique y verificar que esté activo, aprobado y con carrito habilitado
      const product = await BoutiqueProduct.findById(productId);
      if (!product || !product.isActive || product.pendiente || product.allowCart === false) {
        return res.status(404).json({ msg: 'Producto no disponible para compra en carrito' });
      }

      if (product.price <= 0) {
        return res.status(400).json({ msg: 'Este producto no tiene precio de venta configurado' });
      }

      // 2. Verificar que la boutique exista, esté activa y aprobada
      const boutique = await Boutique.findById(product.boutique);
      if (!boutique || !boutique.isActive || boutique.pendiente) {
        return res.status(400).json({ msg: 'La boutique no está activa en este momento' });
      }

      // 3. Verificar pedido mínimo y stock disponible
      const minQty = product.minOrder || 1;
      if (requestedQty < minQty) {
        return res.status(400).json({ msg: `El pedido mínimo para este producto es de ${minQty} ${product.unite || 'unidad(es)'}` });
      }

      if (product.stock < requestedQty) {
        return res.status(400).json({ msg: `Solo quedan ${product.stock} unidades en stock` });
      }

      // 4. Buscar o crear el carrito del usuario
      let cart = await Cart.findOne({ user: req.user._id });
      if (!cart) {
        cart = new Cart({ user: req.user._id, items: [] });
      }

      const itemIndex = cart.items.findIndex(
        (item) => item.product.toString() === productId
      );

      if (itemIndex > -1) {
        const newQuantity = cart.items[itemIndex].quantity + requestedQty;
        if (newQuantity > product.stock) {
          return res.status(400).json({ msg: `No puedes superar el stock disponible (${product.stock})` });
        }
        cart.items[itemIndex].quantity = newQuantity;
        cart.items[itemIndex].unitPrice = product.price; // Actualiza al precio vigente
        if (selectedVariant) {
          cart.items[itemIndex].selectedVariant = selectedVariant;
        }
      } else {
        cart.items.push({
          product: product._id,
          boutique: boutique._id,
          quantity: requestedQty,
          unitPrice: product.price,
          selectedVariant
        });
      }

      cart.totalPrice = calculateTotal(cart.items);
      cart.updatedAt = new Date();
      await cart.save();

      return res.json({
        msg: 'Producto agregado al carrito de la boutique',
        cart,
        itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0)
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  // 🔄 Actualizar cantidad de un producto en el carrito (PUT /api/cart/update/:id)
  updateCartItemQuantity: async (req, res) => {
    try {
      const { id: productId } = req.params;
      const quantity = Number(req.body.quantity);

      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({ msg: 'ID de producto no válido' });
      }

      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ msg: 'La cantidad debe ser un número entero mayor o igual a 1' });
      }

      const cart = await Cart.findOne({ user: req.user._id });
      if (!cart) {
        return res.status(404).json({ msg: 'Carrito no encontrado' });
      }

      const item = cart.items.find((i) => i.product.toString() === productId);
      if (!item) {
        return res.status(404).json({ msg: 'Producto no encontrado en el carrito' });
      }

      const product = await BoutiqueProduct.findById(productId);
      if (!product || !product.isActive || product.pendiente) {
        return res.status(404).json({ msg: 'El producto ya no está disponible' });
      }

      const minQty = product.minOrder || 1;
      if (quantity < minQty) {
        return res.status(400).json({ msg: `Cantidad mínima requerida: ${minQty}` });
      }

      if (quantity > product.stock) {
        return res.status(400).json({ msg: `Stock máximo disponible: ${product.stock}` });
      }

      item.quantity = quantity;
      item.unitPrice = product.price;
      cart.totalPrice = calculateTotal(cart.items);
      cart.updatedAt = new Date();
      await cart.save();

      return res.json({
        msg: 'Cantidad actualizada',
        cart,
        itemCount: cart.items.reduce((sum, i) => sum + i.quantity, 0)
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  // 🗑️ Eliminar producto del carrito (DELETE /api/cart/remove/:id)
  removeFromCart: async (req, res) => {
    try {
      const { id: productId } = req.params;

      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({ msg: 'ID de producto no válido' });
      }

      const cart = await Cart.findOne({ user: req.user._id });
      if (!cart) {
        return res.status(404).json({ msg: 'Carrito no encontrado' });
      }

      const initialLength = cart.items.length;
      cart.items = cart.items.filter((item) => item.product.toString() !== productId);

      if (cart.items.length === initialLength) {
        return res.status(404).json({ msg: 'Producto no encontrado en el carrito' });
      }

      cart.totalPrice = calculateTotal(cart.items);
      cart.updatedAt = new Date();
      await cart.save();

      return res.json({
        msg: 'Producto eliminado del carrito',
        cart,
        itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0)
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  },

  // 🛒 Obtener carrito limpio, sincronizado y agrupado por boutique (GET /api/cart)
  getCart: async (req, res) => {
    try {
      let cart = await Cart.findOne({ user: req.user._id })
        .populate({
          path: 'items.product',
          select: 'title price oldPrice stock unite minOrder images isActive pendiente allowCart etat boutique'
        })
        .populate({
          path: 'items.boutique',
          select: 'nom_boutique slug domaine_boutique isActive pendiente paymentMethods deliveryZones proprietaire.wilaya'
        });

      if (!cart) {
        return res.json({
          items: [],
          boutiqueGroups: [],
          totalPrice: 0,
          itemCount: 0
        });
      }

      // Limpia productos eliminados, inactivos o de boutiques desactivadas
      const validItems = cart.items.filter((item) => {
        const prodOk = item.product && item.product.isActive && !item.product.pendiente && item.product.allowCart !== false;
        const boutOk = item.boutique && item.boutique.isActive && !item.boutique.pendiente;
        return prodOk && boutOk;
      });

      // Sincroniza precio unitario y ajusta cantidad si el stock bajó
      let changed = validItems.length !== cart.items.length;
      for (const item of validItems) {
        const currentPrice = Number(item.product.price || 0);
        if (item.unitPrice !== currentPrice) {
          item.unitPrice = currentPrice;
          changed = true;
        }
        if (item.quantity > item.product.stock && item.product.stock > 0) {
          item.quantity = item.product.stock;
          changed = true;
        }
      }

      cart.items = validItems;
      const newTotal = calculateTotal(cart.items);
      if (cart.totalPrice !== newTotal) {
        cart.totalPrice = newTotal;
        changed = true;
      }

      if (changed) {
        cart.updatedAt = new Date();
        await cart.save();
      }

      const boutiqueGroups = groupItemsByBoutique(cart.items);

      return res.json({
        items: cart.items,
        boutiqueGroups,
        totalPrice: cart.totalPrice,
        itemCount: cart.items.reduce((sum, item) => sum + item.quantity, 0)
      });
    } catch (err) {
      return res.status(500).json({ msg: err.message });
    }
  }
};

module.exports = carritoCtrl;