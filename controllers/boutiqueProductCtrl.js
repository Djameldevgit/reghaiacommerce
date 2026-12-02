// 📂 controllers/boutiqueProductCtrl.js - VERSIÓN ARREGLADA
const Boutique = require('../models/boutiqueModel');
const BoutiqueProduct = require('../models/boutiqueProductModel');
const Category = require('../models/categoryModel');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dfjipgj2o',
  api_key: process.env.CLOUDINARY_API_KEY || '213981915435275',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'wv_IiCM9zzhdiWDNXXo8HZi7wX4',
});

const boutiqueProductCtrl = {
  // ===========================================
  // CREATE BOUTIQUE PRODUCT
  // ===========================================
  createBoutiqueProduct: async (req, res) => {
    try {
      const userId = req.user._id;
      const { boutiqueId } = req.params;
      const {
        title,
        description,
        price,
        images,
        etat,
        categorie,
        subCategory,
        articleType,
        categorySpecificData,
        wilaya,
        commune,
        address,
        phone,
        email,
        stock = 1,
      } = req.body;

      const boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (boutique.user.toString() !== userId.toString()) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      // Verificar límite según plan
      const productCount = await BoutiqueProduct.countDocuments({ boutique: boutiqueId });
      const maxProducts = boutique.plan === 'gratuit' ? 4 : 1000;

      if (productCount >= maxProducts) {
        return res.status(403).json({
          success: false,
          message: `Limite atteinte (${maxProducts} produits maximum)`,
        });
      }

      // Resolver category ObjectId
      let categoryId = boutique.category || null;
      if (!categoryId) {
        const categoryDoc = await Category.findOne({ slug: 'boutiques' });
        if (categoryDoc) categoryId = categoryDoc._id;
      }

      // ✅ FIX 5: validar categorie/subCategory antes de crear
      const finalCategorie = categorie || boutique.categorie;
      const finalSubCategory = subCategory || boutique.subCategory;

      if (!finalCategorie || !finalSubCategory) {
        return res.status(400).json({
          success: false,
          message: 'Catégorie et sous-catégorie requises pour créer un produit',
        });
      }

      // Crear producto SOLO con campos del schema
      const productData = {
        boutique: boutiqueId,
        user: userId,
        category: categoryId,
        categorie: finalCategorie,
        subCategory: finalSubCategory,
        articleType: articleType || boutique.articleType || '',
        title: title || '',
        description: description || '',
        price: price || 0,
        images: images || [],
        etat: etat || 'neuf',
        stock: stock,
        wilaya: wilaya || (boutique.proprietaire ? boutique.proprietaire.wilaya : ''),
        commune: commune || (boutique.proprietaire ? boutique.proprietaire.commune : ''),
        address: address || (boutique.proprietaire ? boutique.proprietaire.adresse : ''),
        phone: phone || (boutique.proprietaire ? boutique.proprietaire.telephone : ''),
        email: email || (boutique.proprietaire ? boutique.proprietaire.email : ''),
        categorySpecificData: categorySpecificData || {},
        isActive: true,
        pendiente: true,
      };

      const newProduct = new BoutiqueProduct(productData);
      await newProduct.save();

      // ✅ FIX 6: incrementar stats AQUÍ (una sola vez)
      await Boutique.findByIdAndUpdate(boutiqueId, {
        $inc: { 'stats.produits': 1 },
      });

      res.status(201).json({
        success: true,
        product: newProduct,
        message: 'Produit ajouté avec succès',
      });
    } catch (error) {
      console.error('❌ Error en createBoutiqueProduct:', error);
      res.status(500).json({
        success: false,
        message: error.message,
        details: error.message,
      });
    }
  },

  // ===========================================
  // GET PRODUCTS PENDIENTES (ADMIN)
  // ===========================================
  getProductsPendientes: async (req, res) => {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const skip = (page - 1) * limit;
      const { boutiqueId, categorie } = req.query;

      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Non authentifié' });
      }

      if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      let query = { pendiente: true, isActive: true };

      if (boutiqueId && boutiqueId !== 'undefined' && boutiqueId !== 'null' && boutiqueId !== '') {
        query.boutique = boutiqueId;
      }

      if (categorie && categorie !== 'undefined' && categorie !== 'null' && categorie !== '') {
        query.categorie = categorie;
      }

      const [products, total] = await Promise.all([
        BoutiqueProduct.find(query)
          .populate('user', 'username avatar')
          .populate('boutique', 'nom_boutique domaine_boutique images couleur_theme')
          .sort('-createdAt')
          .skip(skip)
          .limit(limit)
          .lean(),
        BoutiqueProduct.countDocuments(query),
      ]);

      const totalPages = Math.ceil(total / limit);
      const hasMore = page < totalPages;

      res.json({
        success: true,
        products: products || [],
        total: total || 0,
        page: page,
        limit: limit,
        totalPages: totalPages || 1,
        hasMore: hasMore || false,
      });
    } catch (err) {
      console.error('❌ ERROR EN getProductsPendientes:', err);
      res.status(500).json({
        success: false,
        error: err.message,
        message: 'Erreur lors de la récupération des produits pendients',
      });
    }
  },

  // ===========================================
  // GET COUNT PRODUCTS PENDIENTES
  // ===========================================
  getProductsPendientesCount: async (req, res) => {
    try {
      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      const count = await BoutiqueProduct.countDocuments({
        pendiente: true,
        isActive: true,
      });

      res.json({ success: true, count });
    } catch (err) {
      console.error('❌ Error en getProductsPendientesCount:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  },

  // ===========================================
  // APROBAR PRODUCTO
  // ===========================================
  aprobarProducto: async (req, res) => {
    try {
      const { id } = req.params;

      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      const product = await BoutiqueProduct.findById(id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Produit non trouvé' });
      }

      if (!product.pendiente) {
        return res.status(400).json({ success: false, message: 'Déjà approuvé' });
      }

      product.pendiente = false;
      await product.save();

      // ✅ FIX 6: NO incrementar stats aquí (ya se hizo en create)

      res.json({ success: true, message: 'Produit approuvé avec succès' });
    } catch (err) {
      console.error('❌ Error en aprobarProducto:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  },

  // ===========================================
  // RECHAZAR PRODUCTO
  // ===========================================
  rechazarProducto: async (req, res) => {
    try {
      const { id } = req.params;

      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      const product = await BoutiqueProduct.findById(id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Produit non trouvé' });
      }

      const boutiqueId = product.boutique;

      // Eliminar imágenes de Cloudinary
      if (product.images && product.images.length > 0) {
        for (const image of product.images) {
          if (image.public_id) {
            try {
              await cloudinary.uploader.destroy(image.public_id);
            } catch (err) {
              console.warn('⚠️ Error eliminando imagen:', err.message);
            }
          }
        }
      }

      await BoutiqueProduct.findByIdAndDelete(id);

      // ✅ FIX 10: compensar stats.produits
      await Boutique.findByIdAndUpdate(boutiqueId, {
        $inc: { 'stats.produits': -1 },
      });

      res.json({ success: true, message: 'Produit rejeté avec succès' });
    } catch (err) {
      console.error('❌ Error en rechazarProducto:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  },

  // ===========================================
  // GET BOUTIQUE PRODUCTS (PÚBLICO)
  // ===========================================
  getBoutiqueProducts: async (req, res) => {
    try {
      const { boutiqueId } = req.params;
      const user = req.user || null;

      const boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      const isAdmin = user && (user.role === 'admin' || user.role === 'moderator');
      const isOwner = user && boutique.user.toString() === user._id.toString();

      // Boutique pendiente
      if (boutique.pendiente === true && !isAdmin && !isOwner) {
        return res.status(403).json({
          success: false,
          message: 'Cette boutique est en attente de validation.',
        });
      }

      // ✅ FIX 8: coherencia con getBoutique (boutique inactiva)
      if (boutique.isActive === false && !isAdmin && !isOwner) {
        return res.status(403).json({
          success: false,
          message: "Cette boutique n'est pas encore active.",
        });
      }

      const {
        page = 1,
        limit = 12,
        sort = 'recent',
        search,
        minPrice,
        maxPrice,
        etat,
        wilaya,
      } = req.query;

      const skip = (parseInt(page) - 1) * parseInt(limit);

      let query = { boutique: boutiqueId, isActive: true, pendiente: false };

      if (isAdmin || isOwner) {
        delete query.pendiente;
      }

      if (search && search.trim()) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
        ];
      }

      if (minPrice || maxPrice) {
        query.price = {};
        if (minPrice) query.price.$gte = parseFloat(minPrice);
        if (maxPrice) query.price.$lte = parseFloat(maxPrice);
      }

      if (etat && etat !== 'all') query.etat = etat;
      if (wilaya) query.wilaya = wilaya;

      let sortOption = {};
      switch (sort) {
        case 'price_asc':
          sortOption = { price: 1 };
          break;
        case 'price_desc':
          sortOption = { price: -1 };
          break;
        case 'popular':
          sortOption = { views: -1 };
          break;
        default:
          sortOption = { createdAt: -1 };
          break;
      }

      const [products, total] = await Promise.all([
        BoutiqueProduct.find(query)
          .sort(sortOption)
          .skip(skip)
          .limit(parseInt(limit))
          .populate('user', 'username avatar')
          .populate('boutique', 'nom_boutique couleur_theme images')
          .lean(),
        BoutiqueProduct.countDocuments(query),
      ]);

      const currentPage = parseInt(page);
      const totalPages = Math.ceil(total / parseInt(limit));
      const hasMore = currentPage < totalPages;

      res.json({
        success: true,
        products,
        total,
        page: currentPage,
        totalPages,
        hasMore,
        boutiqueInfo: {
          _id: boutique._id,
          nom_boutique: boutique.nom_boutique,
          pendiente: boutique.pendiente,
        },
      });
    } catch (error) {
      console.error('❌ Error en getBoutiqueProducts:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ===========================================
  // GET SINGLE PRODUCT BY ID
  // ===========================================
  getProductById: async (req, res) => {
    try {
      const { productId } = req.params;

      const product = await BoutiqueProduct.findById(productId)
        .populate('user', 'username avatar fullname')
        .populate('boutique', 'nom_boutique couleur_theme images domaine_boutique');

      if (!product) {
        return res.status(404).json({ success: false, message: 'Produit non trouvé' });
      }

      product.views += 1;
      await product.save();

      res.json({ success: true, product });
    } catch (error) {
      console.error('❌ Error en getProductById:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ===========================================
  // UPDATE BOUTIQUE PRODUCT
  // ===========================================
  updateBoutiqueProduct: async (req, res) => {
    try {
      const { boutiqueId, productId } = req.params;
      const userId = req.user._id;
      const updateData = req.body;

      const boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      const isAdmin = req.user.role === 'admin' || req.user.role === 'moderator';
      if (boutique.user.toString() !== userId.toString() && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      const product = await BoutiqueProduct.findOne({
        _id: productId,
        boutique: boutiqueId,
      });

      if (!product) {
        return res.status(404).json({ success: false, message: 'Produit non trouvé' });
      }

      // Whitelist de campos actualizables (del schema)
      const allowedFields = [
        'title',
        'description',
        'price',
        'images',
        'etat',
        'stock',
        'categorie',
        'subCategory',
        'articleType',
        'categorySpecificData',
        'wilaya',
        'commune',
        'address',
        'phone',
        'email',
      ];

      allowedFields.forEach((field) => {
        if (updateData[field] !== undefined) {
          product[field] = updateData[field];
        }
      });

      // Si lo edita el dueño (no admin), vuelve a pendiente
      if (!isAdmin) {
        product.pendiente = true;
      }

      await product.save();

      res.json({ success: true, product: product });
    } catch (error) {
      console.error('❌ Error en updateBoutiqueProduct:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ===========================================
  // DELETE BOUTIQUE PRODUCT
  // ===========================================
  deleteBoutiqueProduct: async (req, res) => {
    try {
      const { boutiqueId, productId } = req.params;
      const userId = req.user._id;
      const userRole = req.user.role;

      const boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      const isOwner = boutique.user.toString() === userId.toString();
      const isAdmin = userRole === 'admin' || userRole === 'moderator';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Non autorisé à supprimer ce produit',
        });
      }

      const product = await BoutiqueProduct.findOne({
        _id: productId,
        boutique: boutiqueId,
      });

      if (!product) {
        return res.status(404).json({ success: false, message: 'Produit non trouvé' });
      }

      const deletionErrors = [];

      // Eliminar imágenes
      if (product.images && product.images.length > 0) {
        for (const image of product.images) {
          if (image.public_id) {
            try {
              await cloudinary.uploader.destroy(image.public_id);
            } catch (err) {
              deletionErrors.push(`Imagen: ${err.message}`);
            }
          }
        }
      }

      await BoutiqueProduct.findByIdAndDelete(productId);

      // Compensar stats
      await Boutique.findByIdAndUpdate(boutiqueId, {
        $inc: { 'stats.produits': -1 },
      });

      const message =
        deletionErrors.length > 0
          ? `Produit supprimé avec avertissements: ${deletionErrors.join(', ')}`
          : 'Produit supprimé avec succès';

      res.json({
        success: true,
        message: message,
        deletedProductId: productId,
        warnings: deletionErrors.length > 0 ? deletionErrors : undefined,
      });
    } catch (error) {
      console.error('❌ Error en deleteBoutiqueProduct:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ===========================================
  // GET PRODUCTS FROM SAME BOUTIQUE
  // ===========================================
  getProductsFromSameBoutique: async (req, res) => {
    try {
      const { productId } = req.params;
      const { limit = 6 } = req.query;

      const currentProduct = await BoutiqueProduct.findById(productId);
      if (!currentProduct) {
        return res.status(404).json({ success: false, message: 'Produit non trouvé' });
      }

      const products = await BoutiqueProduct.find({
        boutique: currentProduct.boutique,
        _id: { $ne: productId },
        isActive: true,
        pendiente: false,
      })
        .sort('-createdAt')
        .limit(parseInt(limit))
        .populate('boutique', 'nom_boutique couleur_theme images')
        .lean();

      res.json({ success: true, products, count: products.length });
    } catch (error) {
      console.error('❌ Error en getProductsFromSameBoutique:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ===========================================
  // GET SIMILAR PRODUCTS
  // ===========================================
  getSimilarProducts: async (req, res) => {
    try {
      const { productId } = req.params;
      const { limit = 6 } = req.query;

      const currentProduct = await BoutiqueProduct.findById(productId);
      if (!currentProduct) {
        return res.status(404).json({ success: false, message: 'Produit non trouvé' });
      }

      const similarQuery = {
        _id: { $ne: productId },
        isActive: true,
        pendiente: false,
      };

      if (currentProduct.subCategory) {
        similarQuery.$or = [
          { subCategory: currentProduct.subCategory },
          { categorie: currentProduct.categorie },
        ];
      } else if (currentProduct.categorie) {
        similarQuery.categorie = currentProduct.categorie;
      }

      const products = await BoutiqueProduct.find(similarQuery)
        .sort('-createdAt')
        .limit(parseInt(limit))
        .populate('boutique', 'nom_boutique couleur_theme images')
        .lean();

      res.json({ success: true, products, count: products.length });
    } catch (error) {
      console.error('❌ Error en getSimilarProducts:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },
};

module.exports = boutiqueProductCtrl;