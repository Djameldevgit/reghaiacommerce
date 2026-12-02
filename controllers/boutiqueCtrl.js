// 📂 controllers/boutiqueCtrl.js - VERSIÓN ARREGLADA
const Boutique = require('../models/boutiqueModel');
const BoutiqueProduct = require('../models/boutiqueProductModel'); // ✅ FIX 1: import añadido
const Category = require('../models/categoryModel');
const User = require('../models/userModel');

const cloudinary = require('cloudinary').v2;

// Configurar Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dfjipgj2o',
  api_key: process.env.CLOUDINARY_API_KEY || '213981915435275',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'wv_IiCM9zzhdiWDNXXo8HZi7wX4',
});

// Función para generar slug único
const generateUniqueSlug = function (base) {
  if (!base) base = 'boutique';

  var cleanBase = base
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  var finalBase = cleanBase || 'boutique';
  var timestamp = Date.now().toString().slice(-6);
  var random = Math.floor(Math.random() * 1000);
  return finalBase + '-' + timestamp + '-' + random;
};

const boutiqueCtrl = {
  // ============================================
  // CREATE BOUTIQUE
  // ============================================
  createBoutique: async function (req, res) {
    try {
      console.log('🔵 Creando boutique');
      console.log('📦 Body recibido:', JSON.stringify(req.body, null, 2));

      var boutiqueData = req.body;
      var user = req.user;

      // Validación de campos requeridos
      var requiredFields = ['nom_boutique', 'categorie'];
      var missingFields = [];

      for (var i = 0; i < requiredFields.length; i++) {
        var field = requiredFields[i];
        if (!boutiqueData[field]) {
          missingFields.push(field);
        }
      }

      if (missingFields.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Champs requis manquants: ' + missingFields.join(', '),
        });
      }

      var userId = user._id || boutiqueData.user;
      if (!userId) {
        return res.status(400).json({
          success: false,
          message: 'Utilisateur non identifié',
        });
      }

      // Manejo de imágenes según el plan
      var images = boutiqueData.images || [];
      var isFreePlan = boutiqueData.plan === 'gratuit';

      // Lógica: todas requieren aprobación, gratuitas se activan automáticamente
      var isPendiente = true;
      var isActive = isFreePlan ? true : false;

      console.log('📊 Plan:', boutiqueData.plan, '| Gratuito:', isFreePlan);
      console.log('📊 Pendiente:', isPendiente, '| Activo:', isActive);

      // Logo por defecto para plan gratuito
      if (isFreePlan && (!images || images.length === 0)) {
        images = [
          {
            url: 'https://res.cloudinary.com/dfjipgj2o/image/upload/q_auto/f_auto/v1775747960/boutique_to7oea.jpg',
            public_id: 'default_logo_free',
          },
        ];
      }

      // Validar imágenes para planes pagos
      if (!isFreePlan && (!images || images.length === 0)) {
        return res.status(400).json({
          success: false,
          message: 'Au moins une image est requise pour les boutiques payantes',
        });
      }

      // Verificar dominio único
      if (boutiqueData.domaine_boutique) {
        var existingBoutique = await Boutique.findOne({
          domaine_boutique: boutiqueData.domaine_boutique,
        });
        if (existingBoutique) {
          return res.status(400).json({
            success: false,
            message: 'Ce domaine est déjà utilisé',
          });
        }
      }

      // Buscar o crear categoría "Boutiques"
      var boutiquesCategory = await Category.findOne({ slug: 'boutiques', level: 1 });
      if (!boutiquesCategory) {
        boutiquesCategory = await Category.create({
          name: 'Boutiques',
          slug: 'boutiques',
          level: 1,
          description: 'Toutes les boutiques du marketplace',
          isActive: true,
        });
      }

      // Generar slug único
      var slugBase = boutiqueData.domaine_boutique || boutiqueData.nom_boutique;
      var slug = generateUniqueSlug(slugBase);
      var domaine_boutique = boutiqueData.domaine_boutique || slug;

      // Generar subCategory a partir de la categoría
      var subCategory =
        'boutique-' +
        boutiqueData.categorie
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .replace(/[&]/g, 'et')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

      // ✅ FIX 4: description_boutique puede ser null/undefined
      var descriptionValue = boutiqueData.description_boutique;
      if (
        !descriptionValue ||
        typeof descriptionValue !== 'string' ||
        descriptionValue.trim() === ''
      ) {
        descriptionValue = 'Description de la boutique';
      }

      // ✅ FIX 2: calcular date_fin (no date_expiration, que no existe en el schema)
      var dateFin = null;
      var dateDebut = boutiqueData.date_debut || new Date();

      if (isFreePlan) {
        var daysToAdd = 5;
        if (boutiqueData.duree_abonnement === '1mois') daysToAdd = 30;
        else if (boutiqueData.duree_abonnement === '3mois') daysToAdd = 90;
        else if (boutiqueData.duree_abonnement === '6mois') daysToAdd = 180;
        else if (boutiqueData.duree_abonnement === '1an') daysToAdd = 365;
        else daysToAdd = 5;

        dateFin = new Date(dateDebut);
        dateFin.setDate(dateFin.getDate() + daysToAdd);
      } else {
        // Para pagos, se calcula según duree_abonnement cuando el admin confirme
        dateFin = null;
      }

      // ✅ FIX 3: montant_initial, montant_ttc, transaction_id NO están en el modelo.
      // Si los necesitas, añádelos al modelo. Por ahora los omitimos para no ensuciar.
      // Los mantengo como variables por si quieres loggearlos, pero NO se guardan.
      var montantInitial = boutiqueData.montant_initial || 0;
      var montantTtc = boutiqueData.montant_ttc || 0;
      var transactionId = boutiqueData.transaction_id || 'TR-' + Date.now();

      console.log('💳 Datos de pago (NO persistidos, faltan en modelo):', {
        montantInitial,
        montantTtc,
        transactionId,
      });

      // Crear boutique con SOLO campos del schema
      var newBoutique = new Boutique({
        user: userId,
        categorie: boutiqueData.categorie,
        subCategory: boutiqueData.subCategory || subCategory,
        articleType: boutiqueData.articleType || '',
        category: boutiquesCategory._id,
        nom_boutique: boutiqueData.nom_boutique,
        domaine_boutique: domaine_boutique,
        slug: slug,
        slogan_boutique: boutiqueData.slogan_boutique || '',
        description_boutique: descriptionValue,
        images: images,
        header_images: boutiqueData.header_images || [],
        plan: boutiqueData.plan || 'gratuit',
        duree_abonnement: boutiqueData.duree_abonnement || '1mois',
        date_debut: dateDebut,
        date_fin: dateFin, // ✅ FIX 2
        proprietaire: boutiqueData.proprietaire || {},
        reseaux_sociaux: boutiqueData.reseaux_sociaux || {},
        couleur_theme: boutiqueData.couleur_theme || '#2563eb',
        pendiente: isPendiente,
        isActive: isActive,
      });

      await newBoutique.save();

      console.log('✅ Boutique creada:', newBoutique._id);
      console.log('📊 Pendiente:', newBoutique.pendiente, '| Activo:', newBoutique.isActive);
      console.log('📅 Date fin:', newBoutique.date_fin);

      var successMessage = isFreePlan
        ? 'Votre boutique gratuite a été créée. Elle sera visible après validation par un administrateur.'
        : 'Votre boutique a été créée. Elle sera activée après validation et confirmation de paiement.';

      res.status(201).json({
        success: true,
        message: successMessage,
        boutique: {
          _id: newBoutique._id,
          nom_boutique: newBoutique.nom_boutique,
          domaine_boutique: newBoutique.domaine_boutique,
          slug: newBoutique.slug,
          images: newBoutique.images,
          plan: newBoutique.plan,
          isActive: newBoutique.isActive,
          pendiente: newBoutique.pendiente,
          date_fin: newBoutique.date_fin, // ✅ FIX 2
        },
      });
    } catch (error) {
      console.error('❌ Error:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // GET BOUTIQUE BY ID
  // ============================================
  getBoutique: async function (req, res) {
    try {
      var id = req.params.id;
      var userId = req.user ? req.user._id : null;
      var userRole = req.user ? req.user.role : null;

      console.log('🔍 Buscando boutique:', id);

      var boutique = await Boutique.findById(id)
        .populate('user', 'name username avatar email mobile')
        .lean();

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isAdmin = userRole === 'admin' || userRole === 'moderator';
      var isOwner =
        userId && boutique.user && boutique.user._id.toString() === userId.toString();

      // Boutique pendiente
      if (boutique.pendiente === true) {
        if (!isAdmin && !isOwner) {
          return res.status(403).json({
            success: false,
            message: 'Cette boutique est en attente de validation.',
          });
        }
      }

      // Boutique inactiva (ya aprobada pero sin pago)
      if (boutique.isActive === false && boutique.pendiente === false) {
        if (!isAdmin && !isOwner) {
          return res.status(403).json({
            success: false,
            message: "Cette boutique n'est pas encore active.",
          });
        }
      }

      var followersCount = (boutique.followers || []).length;
      var likesCount = (boutique.likes || []).length;
      var produitsCount = (boutique.stats && boutique.stats.produits) || 0;

      var isFollowing = false;
      var isLiked = false;

      if (userId) {
        isFollowing = (boutique.followers || []).some(
          (f) => f.toString() === userId.toString()
        );
        isLiked = (boutique.likes || []).some(
          (l) => l.toString() === userId.toString()
        );
      }

      var boutiqueData = {
        ...boutique,
        followersCount: followersCount,
        likesCount: likesCount,
        stats: {
          ...(boutique.stats || {}),
          produits: produitsCount,
        },
        isFollowing: isFollowing,
        isLiked: isLiked,
      };

      res.json({ success: true, boutique: boutiqueData });
    } catch (error) {
      console.error('❌ Error en getBoutique:', error);
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération de la boutique',
        error: error.message,
      });
    }
  },

  // ============================================
  // GET BOUTIQUES PENDIENTES (Admin)
  // ============================================
  getBoutiquesPendientes: async function (req, res) {
    try {
      var page = parseInt(req.query.page) || 1;
      var limit = parseInt(req.query.limit) || 10;
      var skip = (page - 1) * limit;

      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      var query = { pendiente: true };
      var total = await Boutique.countDocuments(query);
      var boutiques = await Boutique.find(query)
        .populate('user', 'username email name')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit)
        .lean();

      res.json({
        success: true,
        boutiques: boutiques,
        total: total,
        page: page,
        totalPages: Math.ceil(total / limit),
        hasMore: skip + boutiques.length < total,
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ============================================
  // COUNT BOUTIQUES PENDIENTES
  // ============================================
  getBoutiquesPendientesCount: async function (req, res) {
    try {
      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      var count = await Boutique.countDocuments({ pendiente: true });
      res.json({ success: true, count: count });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ============================================
  // APROBAR BOUTIQUE (Admin)
  // ============================================
  aprobarBoutique: async function (req, res) {
    try {
      var id = req.params.id;

      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      var boutique = await Boutique.findById(id);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (!boutique.pendiente) {
        return res.status(400).json({ success: false, message: 'Déjà approuvée' });
      }

      boutique.pendiente = false;
      await boutique.save();

      var message =
        boutique.plan === 'gratuit'
          ? 'Boutique gratuite approuvée. Elle est déjà active et visible.'
          : 'Boutique approuvée. En attente de paiement pour activation.';

          res.json({
            success: true,
            message: message,
            boutique: {
              _id: boutique._id,
              nom_boutique: boutique.nom_boutique,
              plan: boutique.plan,
              pendiente: boutique.pendiente,
              isActive: boutique.isActive,
              user: boutique.user,          // ✅ AÑADIR
              images: boutique.images,      // ✅ AÑADIR
            },
          });
    } catch (error) {
      console.error('❌ Error en aprobarBoutique:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ============================================
  // RECHAZAR BOUTIQUE (Admin)
  // ============================================
  rechazarBoutique: async function (req, res) {
    try {
      var id = req.params.id;

      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      var boutique = await Boutique.findByIdAndDelete(id);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      res.json({ success: true, message: 'Boutique rejetée et supprimée' });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ============================================
  // GET BOUTIQUES APROBADAS (Admin)
  // ============================================
  getBoutiquesAprobadas: async function (req, res) {
    try {
      var page = parseInt(req.query.page) || 1;
      var limit = parseInt(req.query.limit) || 10;
      var skip = (page - 1) * limit;

      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      var query = { pendiente: false };
      var total = await Boutique.countDocuments(query);
      var boutiques = await Boutique.find(query)
        .populate('user', 'username email name')
        .sort('-createdAt')
        .skip(skip)
        .limit(limit)
        .lean();

      res.json({
        success: true,
        boutiques: boutiques,
        total: total,
        page: page,
        totalPages: Math.ceil(total / limit),
        hasMore: skip + boutiques.length < total,
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ============================================
  // UPDATE ADMIN BOUTIQUE STATUS
  // ============================================
  updateAdminBoutiqueStatus: async function (req, res) {
    try {
      var id = req.params.id;
      var isActive = req.body.isActive;

      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      var boutique = await Boutique.findById(id);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      boutique.isActive = isActive;
      await boutique.save();

      res.json({
        success: true,
        message: isActive ? 'Boutique activée' : 'Boutique désactivée',
        boutique: { _id: boutique._id, isActive: boutique.isActive },
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

  // ============================================
  // GET USER BOUTIQUES
  // ============================================
  getUserBoutiques: async function (req, res) {
    try {
      var user = req.user;
      var boutiques = await Boutique.find({ user: user._id })
        .sort({ createdAt: -1 })
        .lean();

      res.json({ success: true, boutiques: boutiques });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // UPDATE BOUTIQUE
  // ============================================
  updateBoutique: async function (req, res) {
    try {
      var id = req.params.boutiqueId;
      var updateData = req.body;
      var user = req.user;

      var boutique = await Boutique.findById(id);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isAdmin = user.role === 'admin' || user.role === 'moderator';
      if (boutique.user.toString() !== user._id.toString() && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      // Whitelist de campos actualizables (los del schema)
      var allowedFields = [
        'nom_boutique',
        'slogan_boutique',
        'description_boutique',
        'images',
        'header_images',
        'plan',
        'duree_abonnement',
        'date_debut',
        'date_fin',
        'proprietaire',
        'reseaux_sociaux',
        'couleur_theme',
      ];

      allowedFields.forEach(function (field) {
        if (updateData[field] !== undefined) {
          boutique[field] = updateData[field];
        }
      });

      await boutique.save();

      res.json({
        success: true,
        message: 'Boutique mise à jour',
        boutique: boutique,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // DELETE BOUTIQUE
  // ============================================
  deleteBoutique: async (req, res) => {
    try {
      const boutiqueId = req.params.boutiqueId;
      const userId = req.user._id;
      const userRole = req.user.role;

      console.log('🗑️ Eliminando boutique:', boutiqueId);

      const boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      const isOwner = boutique.user.toString() === userId.toString();
      const isAdmin = userRole === 'admin' || userRole === 'moderator';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Non autorisé à supprimer cette boutique',
        });
      }

      const deletionErrors = [];

      // 1. Eliminar productos de la boutique (✅ FIX 1: ya está importado)
      const products = await BoutiqueProduct.find({ boutique: boutiqueId });

      if (products.length > 0) {
        console.log(`📦 Eliminando ${products.length} productos...`);
        for (const product of products) {
          if (product.images && product.images.length > 0) {
            for (const image of product.images) {
              if (image.public_id) {
                try {
                  await cloudinary.uploader.destroy(image.public_id);
                } catch (err) {
                  deletionErrors.push(`Producto ${product._id}: ${err.message}`);
                }
              }
            }
          }
          await BoutiqueProduct.findByIdAndDelete(product._id);
        }
      }

      // 2. Eliminar imágenes de la boutique
      if (boutique.images && boutique.images.length > 0) {
        for (const image of boutique.images) {
          if (image.public_id) {
            try {
              await cloudinary.uploader.destroy(image.public_id);
            } catch (err) {
              deletionErrors.push(`Imagen boutique: ${err.message}`);
            }
          } else if (image.url && image.url.includes('cloudinary.com')) {
            try {
              const match = image.url.match(/\/upload\/(?:v\d+\/)?(.+?)\.\w+$/);
              if (match) await cloudinary.uploader.destroy(match[1]);
            } catch (err) {
              deletionErrors.push(`Imagen boutique URL: ${err.message}`);
            }
          }
        }
      }

      if (boutique.header_images && boutique.header_images.length > 0) {
        for (const headerImage of boutique.header_images) {
          if (headerImage.public_id) {
            try {
              await cloudinary.uploader.destroy(headerImage.public_id);
            } catch (err) {
              deletionErrors.push(`Header image: ${err.message}`);
            }
          }
        }
      }

      // 3. Limpiar referencias en usuarios
      if (boutique.followers && boutique.followers.length > 0) {
        try {
          await User.updateMany(
            { _id: { $in: boutique.followers } },
            { $pull: { followingBoutiques: boutiqueId } }
          );
        } catch (err) {
          deletionErrors.push(`Followers: ${err.message}`);
        }
      }

      if (boutique.likes && boutique.likes.length > 0) {
        try {
          await User.updateMany(
            { _id: { $in: boutique.likes } },
            { $pull: { likedBoutiques: boutiqueId } }
          );
        } catch (err) {
          deletionErrors.push(`Likes: ${err.message}`);
        }
      }

      // 4. Eliminar boutique
      await Boutique.findByIdAndDelete(boutiqueId);

      const message =
        deletionErrors.length > 0
          ? `Boutique supprimée, mais avec quelques avertissements: ${deletionErrors.join(', ')}`
          : 'Boutique supprimée avec succès';

      res.json({
        success: true,
        message: message,
        deletedBoutiqueId: boutiqueId,
        deletedProductsCount: products.length,
        warnings: deletionErrors.length > 0 ? deletionErrors : undefined,
      });
    } catch (error) {
      console.error('❌ Error en deleteBoutique:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // FILTER BOUTIQUES (Home)
  // ============================================
// ============================================
// FILTER BOUTIQUES (Home)
// ============================================
filterBoutiques: async function (req, res) {
  try {
    var page = parseInt(req.query.page) || 1;
    var limit = parseInt(req.query.limit) || 12;
    var skip = (page - 1) * limit;

    var user = req.user;
    var filter = { isActive: true };

    // Público: solo aprobadas
    if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
      filter.pendiente = false;
    }

    // ✅ FIX: NO filtrar por 'categorie' cuando el param es 'boutiques'
    //    (es la categoría "contenedora" del Home, no la categoría real de la boutique)
    if (
      req.query.category &&
      req.query.category !== 'all' &&
      req.query.category !== 'boutiques'   // ← ESTA línea es la clave
    ) {
      filter.categorie = req.query.category;
    }

    // Filtros opcionales extra
    if (req.query.subCategory) {
      filter.subCategory = req.query.subCategory;
    }
    if (req.query.plan) {
      filter.plan = req.query.plan;
    }
    if (req.query.wilaya) {
      filter['proprietaire.wilaya'] = req.query.wilaya;
    }

    var boutiques = await Boutique.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('user', 'name username avatar')
      .lean();

    var total = await Boutique.countDocuments(filter);

    res.json({
      success: true,
      boutiques: boutiques,
      total: total,
      page: page,
      hasMore: skip + boutiques.length < total,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
},
  // ============================================
  // ADD VIEW
  // ============================================
  addView: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var userId = req.user ? req.user._id : null;
      var ip = req.ip || req.connection.remoteAddress;
      var sessionId = req.sessionID;
      var viewerId = userId ? userId.toString() : sessionId || ip;

      var boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (!boutique.viewHistory) boutique.viewHistory = [];

      var oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      boutique.viewHistory = boutique.viewHistory.filter(function (view) {
        return view.timestamp && view.timestamp > oneDayAgo;
      });

      var existingView = null;
      for (var i = 0; i < boutique.viewHistory.length; i++) {
        if (boutique.viewHistory[i].viewerId === viewerId) {
          existingView = boutique.viewHistory[i];
          break;
        }
      }

      if (!existingView) {
        boutique.viewHistory.push({
          viewerId: viewerId,
          timestamp: new Date(),
          userAgent: req.headers['user-agent'] || 'unknown',
        });
        boutique.views = (boutique.views || 0) + 1;
        await boutique.save();
      }

      res.json({ success: true, views: boutique.views || 0 });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // FOLLOW BOUTIQUE
  // ============================================
  followBoutique: async function (req, res) {
    try {
      var userId = req.user._id;
      var boutiqueId = req.params.boutiqueId;

      var boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (!boutique.followers) boutique.followers = [];

      var alreadyFollowing = boutique.followers.some(
        (id) => id.toString() === userId.toString()
      );

      if (alreadyFollowing) {
        boutique.followers = boutique.followers.filter(
          (id) => id.toString() !== userId.toString()
        );
      } else {
        boutique.followers.push(userId);
      }

      await boutique.save();

      res.json({
        success: true,
        following: !alreadyFollowing,
        followersCount: boutique.followers.length,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // LIKE BOUTIQUE
  // ============================================
  likeBoutique: async function (req, res) {
    try {
      var userId = req.user._id;
      var boutiqueId = req.params.boutiqueId;

      var boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (!boutique.likes) boutique.likes = [];

      var alreadyLiked = boutique.likes.some(
        (id) => id.toString() === userId.toString()
      );

      if (alreadyLiked) {
        boutique.likes = boutique.likes.filter(
          (id) => id.toString() !== userId.toString()
        );
      } else {
        boutique.likes.push(userId);
      }

      await boutique.save();

      res.json({
        success: true,
        liked: !alreadyLiked,
        likesCount: boutique.likes.length,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // GET FOLLOWERS COUNT
  // ============================================
  getBoutiqueFollowers: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var boutique = await Boutique.findById(boutiqueId).select('followers');

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var followersCount = boutique.followers ? boutique.followers.length : 0;
      var userFollowing = false;

      if (req.user && req.user._id) {
        userFollowing = (boutique.followers || []).some(
          (id) => id.toString() === req.user._id.toString()
        );
      }

      res.json({ success: true, followersCount: followersCount, userFollowing: userFollowing });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // GET LIKES COUNT
  // ============================================
  getBoutiqueLikes: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var boutique = await Boutique.findById(boutiqueId).select('likes');

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var likesCount = boutique.likes ? boutique.likes.length : 0;
      var userLiked = false;

      if (req.user && req.user._id) {
        userLiked = (boutique.likes || []).some(
          (id) => id.toString() === req.user._id.toString()
        );
      }

      res.json({ success: true, likesCount: likesCount, userLiked: userLiked });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // UPDATE BOUTIQUE HEADER IMAGES
  // ============================================
  updateBoutiqueHeaderImages: async function (req, res) {
    try {
      const boutiqueId = req.params.boutiqueId;
      const headerImages = req.body.header_images || req.body.images || [];
      const user = req.user;

      if (!user) {
        return res.status(401).json({ success: false, message: 'Utilisateur non authentifié' });
      }

      const boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (boutique.user.toString() !== user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      if (!Array.isArray(headerImages)) {
        return res.status(400).json({ success: false, message: 'header_images doit être un tableau' });
      }

      var hasFiles = headerImages.some((img) => img.file);
      if (hasFiles) {
        return res.status(400).json({
          success: false,
          message: "Les images doivent être téléchargées avant d'être envoyées au serveur",
        });
      }

      var finalHeaderImages = headerImages.map((img) => {
        if (typeof img === 'string') return { url: img, public_id: null };
        return {
          url: img.url || img.secure_url,
          public_id: img.public_id || null,
          alt: img.alt || 'Header image',
        };
      });

      boutique.header_images = finalHeaderImages;
      await boutique.save();

      res.json({
        success: true,
        message: 'Images mises à jour',
        header_images: boutique.header_images,
      });
    } catch (error) {
      console.error('❌ Error en updateBoutiqueHeaderImages:', error);
      res.status(500).json({ success: false, message: error.message || 'Erreur serveur' });
    }
  },

  // ============================================
  // DELETE BOUTIQUE HEADER IMAGE
  // ============================================
  deleteBoutiqueHeaderImage: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var imageId = req.params.imageId;
      var user = req.user;

      var boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (boutique.user.toString() !== user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: 'Non autorisé à modifier cette boutique',
        });
      }

      var imageToDelete = null;
      var imageIndex = -1;

      for (var i = 0; i < boutique.header_images.length; i++) {
        var img = boutique.header_images[i];
        if (img._id && img._id.toString() === imageId) {
          imageToDelete = img;
          imageIndex = i;
          break;
        }
        if (img.public_id === imageId) {
          imageToDelete = img;
          imageIndex = i;
          break;
        }
      }

      if (!imageToDelete) {
        return res.status(404).json({ success: false, message: 'Image non trouvée' });
      }

      if (imageToDelete.public_id) {
        try {
          await cloudinary.uploader.destroy(imageToDelete.public_id);
        } catch (cloudinaryErr) {
          console.warn('⚠️ No se pudo eliminar de Cloudinary:', cloudinaryErr.message);
        }
      }

      boutique.header_images = boutique.header_images.filter((_, idx) => idx !== imageIndex);
      await boutique.save();

      res.json({
        success: true,
        message: 'Image supprimée avec succès',
        header_images: boutique.header_images,
      });
    } catch (error) {
      console.error('❌ Error en deleteBoutiqueHeaderImage:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // CHECK FOLLOW
  // ============================================
  checkFollowBoutique: async function (req, res) {
    try {
      const userId = req.user._id;
      const boutiqueId = req.params.boutiqueId;

      const boutique = await Boutique.findById(boutiqueId).select('followers');
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      const following = (boutique.followers || []).some(
        (id) => id.toString() === userId.toString()
      );

      res.json({ success: true, following: following });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // CHECK LIKE
  // ============================================
  checkLikeBoutique: async function (req, res) {
    try {
      const userId = req.user._id;
      const boutiqueId = req.params.boutiqueId;

      const boutique = await Boutique.findById(boutiqueId).select('likes');
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      const liked = (boutique.likes || []).some(
        (id) => id.toString() === userId.toString()
      );

      res.json({ success: true, liked: liked });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // GET VIEWERS LIST
  // ============================================
  getViewersList: async function (req, res) {
    try {
      const boutiqueId = req.params.boutiqueId;

      const boutique = await Boutique.findById(boutiqueId).select('viewHistory');
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const recentViews = (boutique.viewHistory || []).filter(
        (v) => v.timestamp && v.timestamp > oneDayAgo
      );

      const seenIds = {};
      const viewerIds = [];
      recentViews.forEach((v) => {
        if (!seenIds[v.viewerId]) {
          seenIds[v.viewerId] = true;
          viewerIds.push(v.viewerId);
        }
      });

      let viewers = [];
      if (viewerIds.length > 0) {
        viewers = await User.find(
          { _id: { $in: viewerIds } },
          'name username avatar email'
        ).lean();
      }

      res.json({ success: true, viewers: viewers, count: viewers.length });
    } catch (error) {
      console.error('❌ Error en getViewersList:', error);
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // GET FOLLOWERS LIST
  // ============================================
  getFollowersList: async function (req, res) {
    try {
      const boutiqueId = req.params.boutiqueId;

      const boutique = await Boutique.findById(boutiqueId)
        .select('followers nom_boutique')
        .populate('followers', 'name username avatar email');

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      res.json({
        success: true,
        followers: boutique.followers || [],
        count: (boutique.followers || []).length,
        boutique: { id: boutique._id, nom: boutique.nom_boutique },
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // GET LIKES LIST
  // ============================================
  getLikesList: async function (req, res) {
    try {
      const boutiqueId = req.params.boutiqueId;

      const boutique = await Boutique.findById(boutiqueId)
        .select('likes nom_boutique')
        .populate('likes', 'name username avatar email');

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      res.json({
        success: true,
        likes: boutique.likes || [],
        count: (boutique.likes || []).length,
        boutique: { id: boutique._id, nom: boutique.nom_boutique },
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // ACTIVAR BOUTIQUE DE PAGO (Admin)
  // ============================================
  activarBoutiquePago: async function (req, res) {
    try {
      var id = req.params.id;

      if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      var boutique = await Boutique.findById(id);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (boutique.plan === 'gratuit') {
        return res.status(400).json({
          success: false,
          message: 'Les boutiques gratuites sont automatiquement activées',
        });
      }

      if (boutique.isActive === true) {
        return res.status(400).json({ success: false, message: 'Déjà activée' });
      }

      boutique.isActive = true;
      await boutique.save();

      res.json({
        success: true,
        message: 'Boutique activée avec succès après confirmation du paiement',
        boutique: {
          _id: boutique._id,
          nom_boutique: boutique.nom_boutique,
          plan: boutique.plan,
          isActive: boutique.isActive,
        },
      });
    } catch (error) {
      console.error('❌ Error en activarBoutiquePago:', error);
      res.status(500).json({ success: false, error: error.message });
    }
  },
};

module.exports = boutiqueCtrl;