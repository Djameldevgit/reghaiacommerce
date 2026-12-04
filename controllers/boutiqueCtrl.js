// 📂 controllers/boutiqueCtrl.js
const Boutique = require('../models/boutiqueModel');
const BoutiqueProduct = require('../models/boutiqueProductModel');
const Category = require('../models/categoryModel');
const User = require('../models/userModel');
const cloudinary = require('cloudinary').v2;

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dfjipgj2o',
  api_key: process.env.CLOUDINARY_API_KEY || '213981915435275',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'wv_IiCM9zzhdiWDNXXo8HZi7wX4',
});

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

const sanitizeImageArray = function (arr, prefix) {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter(function (item) {
      return item && typeof item.url === 'string' && item.url.trim() !== '';
    })
    .map(function (item, idx) {
      return {
        url: item.url.trim(),
        public_id:
          typeof item.public_id === 'string' && item.public_id.trim() !== ''
            ? item.public_id.trim()
            : (prefix || 'img') + '_' + Date.now() + '_' + idx,
      };
    });
};

const sanitizePaymentMethods = function (pm) {
  var source = pm && typeof pm === 'object' ? pm : {};
  var ccp = source.ccp && typeof source.ccp === 'object' ? source.ccp : {};
  var enabled = Boolean(ccp.enabled);

  return {
    cod: source.cod !== undefined ? Boolean(source.cod) : true,
    ccp: {
      enabled: enabled,
      rip: enabled ? String(ccp.rip || '').trim() : '',
      baridimob: enabled ? String(ccp.baridimob || '').trim() : '',
      holderName: enabled ? String(ccp.holderName || '').trim() : '',
    },
  };
};

const boutiqueCtrl = {
  // ============================================
  // CREATE BOUTIQUE
  // ============================================
  createBoutique: async function (req, res) {
    try {
      var boutiqueData = req.body || {};
      var user = req.user;

      var categoryInput = boutiqueData.categorie || boutiqueData.category;
      if (!boutiqueData.nom_boutique || !categoryInput) {
        return res.status(400).json({
          success: false,
          message: 'Champs requis manquants: nom_boutique, categorie',
        });
      }

      var userId = (user && user._id) || boutiqueData.user;
      if (!userId) {
        return res.status(400).json({
          success: false,
          message: 'Utilisateur non identifié',
        });
      }

      var images = sanitizeImageArray(boutiqueData.images, 'logo');
      var headerImages = sanitizeImageArray(boutiqueData.header_images, 'banner');
      var isFreePlan = boutiqueData.plan === 'gratuit';
      var isPendiente = true;
      var isActive = isFreePlan ? true : false;

      if (isFreePlan && images.length === 0) {
        images = [
          {
            url: 'https://res.cloudinary.com/dfjipgj2o/image/upload/q_auto/f_auto/v1775747960/boutique_to7oea.jpg',
            public_id: 'default_logo_free',
          },
        ];
      }

      if (!isFreePlan && images.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Au moins une image est requise pour les boutiques payantes',
        });
      }

      if (boutiqueData.domaine_boutique) {
        var existingBoutique = await Boutique.findOne({
          domaine_boutique: boutiqueData.domaine_boutique.trim(),
        });
        if (existingBoutique) {
          return res.status(400).json({
            success: false,
            message: 'Ce domaine est déjà utilisé',
          });
        }
      }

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

      var slugBase = boutiqueData.domaine_boutique || boutiqueData.nom_boutique;
      var slug = generateUniqueSlug(slugBase);
      var domaineBoutique = (boutiqueData.domaine_boutique || '').trim() || slug;

      var descriptionValue =
        typeof boutiqueData.description_boutique === 'string' &&
        boutiqueData.description_boutique.trim() !== ''
          ? boutiqueData.description_boutique.trim()
          : 'Description de la boutique';

      var dateFin = null;
      var dateDebut = boutiqueData.date_debut ? new Date(boutiqueData.date_debut) : new Date();

      if (isFreePlan) {
        var daysToAdd = 5;
        if (boutiqueData.duree_abonnement === '1mois') daysToAdd = 30;
        else if (boutiqueData.duree_abonnement === '3mois') daysToAdd = 90;
        else if (boutiqueData.duree_abonnement === '6mois') daysToAdd = 180;
        else if (boutiqueData.duree_abonnement === '1an') daysToAdd = 365;

        dateFin = new Date(dateDebut);
        dateFin.setDate(dateFin.getDate() + daysToAdd);
      }

      var newBoutique = new Boutique({
        user: userId,
        category: boutiquesCategory._id,
        categorie: String(categoryInput),
        subCategory: boutiqueData.subCategory || 'boutiques',
        articleType: boutiqueData.articleType || '',
        nom_boutique: boutiqueData.nom_boutique.trim(),
        domaine_boutique: domaineBoutique,
        slug: slug,
        slogan_boutique: (boutiqueData.slogan_boutique || '').trim(),
        description_boutique: descriptionValue,
        images: images,
        header_images: headerImages,
        plan: boutiqueData.plan || 'gratuit',
        duree_abonnement: boutiqueData.duree_abonnement || '1mois',
        date_debut: dateDebut,
        date_fin: dateFin,
        proprietaire: boutiqueData.proprietaire || {},
        paymentMethods: sanitizePaymentMethods(boutiqueData.paymentMethods),
        reseaux_sociaux: boutiqueData.reseaux_sociaux || {},
        couleur_theme: boutiqueData.couleur_theme || '#2563eb',
        montant_initial: Number(boutiqueData.montant_initial) || 0,
        mois_offerts: Number(boutiqueData.mois_offerts) || 0,
        montant_ttc: Number(boutiqueData.montant_ttc) || 0,
        methode_paiement: isFreePlan ? '' : boutiqueData.methode_paiement || '',
        client_nom: (boutiqueData.client_nom || '').trim(),
        client_telephone: (boutiqueData.client_telephone || '').trim(),
        pendiente: isPendiente,
        isActive: isActive,
      });

      await newBoutique.save();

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
          header_images: newBoutique.header_images,
          plan: newBoutique.plan,
          isActive: newBoutique.isActive,
          pendiente: newBoutique.pendiente,
          date_fin: newBoutique.date_fin,
        },
      });
    } catch (error) {
      console.error('❌ Error en createBoutique:', error);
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

      var boutique = await Boutique.findById(id)
        .populate('user', 'name username avatar email mobile')
        .lean();

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isAdmin = userRole === 'admin' || userRole === 'moderator';
      var isOwner =
        userId && boutique.user && boutique.user._id.toString() === userId.toString();

      if (boutique.pendiente === true && !isAdmin && !isOwner) {
        return res.status(403).json({
          success: false,
          message: 'Cette boutique est en attente de validation.',
        });
      }

      if (boutique.isActive === false && boutique.pendiente === false && !isAdmin && !isOwner) {
        return res.status(403).json({
          success: false,
          message: "Cette boutique n'est pas encore active.",
        });
      }

      var followersCount = (boutique.followers || []).length;
      var likesCount = (boutique.likes || []).length;
      var produitsCount = (boutique.stats && boutique.stats.produits) || 0;

      var isFollowing = userId
        ? (boutique.followers || []).some((f) => f.toString() === userId.toString())
        : false;
      var isLiked = userId
        ? (boutique.likes || []).some((l) => l.toString() === userId.toString())
        : false;

      res.json({
        success: true,
        boutique: {
          ...boutique,
          followersCount: followersCount,
          likesCount: likesCount,
          stats: {
            ...(boutique.stats || {}),
            produits: produitsCount,
          },
          isFollowing: isFollowing,
          isLiked: isLiked,
        },
      });
    } catch (error) {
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
          user: boutique.user,
          images: boutique.images,
          header_images: boutique.header_images,
        },
      });
    } catch (error) {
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
      var updateData = req.body || {};
      var user = req.user;

      var boutique = await Boutique.findById(id);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isAdmin = user.role === 'admin' || user.role === 'moderator';
      if (boutique.user.toString() !== user._id.toString() && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      if (updateData.images !== undefined) {
        boutique.images = sanitizeImageArray(updateData.images, 'logo');
      }
      if (updateData.header_images !== undefined) {
        boutique.header_images = sanitizeImageArray(updateData.header_images, 'banner');
      }
      if (updateData.paymentMethods !== undefined) {
        boutique.paymentMethods = sanitizePaymentMethods(updateData.paymentMethods);
      }

      var directFields = [
        'nom_boutique',
        'slogan_boutique',
        'description_boutique',
        'subCategory',
        'articleType',
        'plan',
        'duree_abonnement',
        'date_debut',
        'date_fin',
        'proprietaire',
        'reseaux_sociaux',
        'couleur_theme',
        'montant_initial',
        'mois_offerts',
        'montant_ttc',
        'methode_paiement',
        'client_nom',
        'client_telephone',
      ];

      directFields.forEach(function (field) {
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

      const products = await BoutiqueProduct.find({ boutique: boutiqueId });
      if (products.length > 0) {
        for (const product of products) {
          if (product.images && product.images.length > 0) {
            for (const image of product.images) {
              if (image.public_id) {
                try {
                  await cloudinary.uploader.destroy(image.public_id);
                } catch (err) {
                  deletionErrors.push(`Produit ${product._id}: ${err.message}`);
                }
              }
            }
          }
          await BoutiqueProduct.findByIdAndDelete(product._id);
        }
      }

      if (boutique.images && boutique.images.length > 0) {
        for (const image of boutique.images) {
          if (image.public_id) {
            try {
              await cloudinary.uploader.destroy(image.public_id);
            } catch (err) {
              deletionErrors.push(`Logo boutique: ${err.message}`);
            }
          } else if (image.url && image.url.includes('cloudinary.com')) {
            try {
              const match = image.url.match(/\/upload\/(?:v\d+\/)?(.+?)\.\w+$/);
              if (match) await cloudinary.uploader.destroy(match[1]);
            } catch (err) {
              deletionErrors.push(`Logo boutique URL: ${err.message}`);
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
              deletionErrors.push(`Image fond: ${err.message}`);
            }
          } else if (headerImage.url && headerImage.url.includes('cloudinary.com')) {
            try {
              const match = headerImage.url.match(/\/upload\/(?:v\d+\/)?(.+?)\.\w+$/);
              if (match) await cloudinary.uploader.destroy(match[1]);
            } catch (err) {
              deletionErrors.push(`Image fond URL: ${err.message}`);
            }
          }
        }
      }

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

      await Boutique.findByIdAndDelete(boutiqueId);

      res.json({
        success: true,
        message:
          deletionErrors.length > 0
            ? `Boutique supprimée avec avertissements: ${deletionErrors.join(', ')}`
            : 'Boutique supprimée avec succès',
        deletedBoutiqueId: boutiqueId,
        deletedProductsCount: products.length,
        warnings: deletionErrors.length > 0 ? deletionErrors : undefined,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // FILTER BOUTIQUES
  // ============================================
  filterBoutiques: async function (req, res) {
    try {
      var page = parseInt(req.query.page) || 1;
      var limit = parseInt(req.query.limit) || 12;
      var skip = (page - 1) * limit;

      var user = req.user;
      var filter = { isActive: true };

      if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
        filter.pendiente = false;
      }

      if (
        req.query.category &&
        req.query.category !== 'all' &&
        req.query.category !== 'boutiques'
      ) {
        filter.categorie = req.query.category;
      }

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
      var ip = req.ip || (req.connection && req.connection.remoteAddress);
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

      var existingView = boutique.viewHistory.find(function (v) {
        return v.viewerId === viewerId;
      });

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

      var userFollowing =
        req.user && req.user._id
          ? (boutique.followers || []).some((id) => id.toString() === req.user._id.toString())
          : false;

      res.json({
        success: true,
        followersCount: (boutique.followers || []).length,
        userFollowing: userFollowing,
      });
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

      var userLiked =
        req.user && req.user._id
          ? (boutique.likes || []).some((id) => id.toString() === req.user._id.toString())
          : false;

      res.json({
        success: true,
        likesCount: (boutique.likes || []).length,
        userLiked: userLiked,
      });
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
      const rawHeaders = req.body.header_images || req.body.images || [];
      const user = req.user;

      if (!user) {
        return res.status(401).json({ success: false, message: 'Utilisateur non authentifié' });
      }

      const boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      const isAdmin = user.role === 'admin' || user.role === 'moderator';
      if (boutique.user.toString() !== user._id.toString() && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      if (!Array.isArray(rawHeaders)) {
        return res.status(400).json({
          success: false,
          message: 'header_images doit être un tableau',
        });
      }

      if (rawHeaders.some((img) => img && img.file)) {
        return res.status(400).json({
          success: false,
          message: "Les images doivent être téléchargées avant d'être envoyées au serveur",
        });
      }

      boutique.header_images = sanitizeImageArray(rawHeaders, 'banner');
      await boutique.save();

      res.json({
        success: true,
        message: 'Images de fond mises à jour',
        header_images: boutique.header_images,
        boutique: boutique,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },
















  filterBoutiques: async function (req, res) {
    try {
      var page = parseInt(req.query.page) || 1;
      var limit = parseInt(req.query.limit) || 12;
      var skip = (page - 1) * limit;

      var user = req.user;
      var filter = { isActive: true };

      if (!user || (user.role !== 'admin' && user.role !== 'moderator')) {
        filter.pendiente = false;
      }

      if (
        req.query.category &&
        req.query.category !== 'all' &&
        req.query.category !== 'boutiques'
      ) {
        filter.categorie = req.query.category;
      }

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
  // 2. RUTAS DE ADMIN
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
      if (boutique.plan === 'gratuit') {
        boutique.isActive = true;
      }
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
          user: boutique.user,
          images: boutique.images,
          header_images: boutique.header_images,
        },
      });
    } catch (error) {
      res.status(500).json({ success: false, error: error.message });
    }
  },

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

      var startDate = req.body && req.body.date_debut ? new Date(req.body.date_debut) : new Date();
      boutique.pendiente = false;
      boutique.isActive = true;
      boutique.date_debut = startDate;
      boutique.date_fin = computeSubscriptionEndDate(
        startDate,
        boutique.plan,
        boutique.duree_abonnement,
        boutique.mois_offerts
      );

      if (req.body && req.body.methode_paiement) {
        boutique.methode_paiement = String(req.body.methode_paiement).trim();
      }

      await boutique.save();

      res.json({
        success: true,
        message: 'Paiement confirmé et boutique activée',
        boutique: boutique,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  updateAdminBoutiqueStatus: async function (req, res) {
    try {
      var id = req.params.id;
      var isActive = Boolean(req.body.isActive);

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
  // 3. RUTAS DE VERIFICACIÓN (check)
  // ============================================
  checkFollowBoutique: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var userId = req.user && req.user._id ? req.user._id.toString() : null;

      var boutique = await Boutique.findById(boutiqueId).select('followers');
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var followers = boutique.followers || [];
      var isFollowing = userId
        ? followers.some(function (id) {
            return id.toString() === userId;
          })
        : false;

      res.json({
        success: true,
        following: isFollowing,
        isFollowing: isFollowing,
        followersCount: followers.length,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  checkLikeBoutique: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var userId = req.user && req.user._id ? req.user._id.toString() : null;

      var boutique = await Boutique.findById(boutiqueId).select('likes');
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var likes = boutique.likes || [];
      var isLiked = userId
        ? likes.some(function (id) {
            return id.toString() === userId;
          })
        : false;

      res.json({
        success: true,
        liked: isLiked,
        isLiked: isLiked,
        likesCount: likes.length,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // 4. RUTAS DE LISTAS (followers, likes, viewers)
  // ============================================
  getBoutiqueFollowers: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var boutique = await Boutique.findById(boutiqueId).select('followers');

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var followers = boutique.followers || [];
      var userFollowing =
        req.user && req.user._id
          ? followers.some(function (id) {
              return id.toString() === req.user._id.toString();
            })
          : false;

      res.json({
        success: true,
        followersCount: followers.length,
        userFollowing: userFollowing,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  getBoutiqueLikes: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var boutique = await Boutique.findById(boutiqueId).select('likes');

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var likes = boutique.likes || [];
      var userLiked =
        req.user && req.user._id
          ? likes.some(function (id) {
              return id.toString() === req.user._id.toString();
            })
          : false;

      res.json({
        success: true,
        likesCount: likes.length,
        userLiked: userLiked,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  getViewersList: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var boutique = await Boutique.findById(boutiqueId)
        .select('views viewHistory')
        .lean();

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var history = Array.isArray(boutique.viewHistory) ? boutique.viewHistory : [];
      res.json({
        success: true,
        views: boutique.views || 0,
        viewersCount: history.length,
        viewers: history,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  getFollowersList: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var boutique = await Boutique.findById(boutiqueId)
        .populate('followers', 'name username avatar')
        .select('followers')
        .lean();

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var followers = Array.isArray(boutique.followers) ? boutique.followers : [];
      res.json({
        success: true,
        followers: followers,
        count: followers.length,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  getLikesList: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var boutique = await Boutique.findById(boutiqueId)
        .populate('likes', 'name username avatar')
        .select('likes')
        .lean();

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var likes = Array.isArray(boutique.likes) ? boutique.likes : [];
      res.json({
        success: true,
        likes: likes,
        count: likes.length,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // 5. RUTAS CRUD
  // ============================================
  createBoutique: async function (req, res) {
    try {
      var boutiqueData = req.body || {};
      var user = req.user;

      var categoryInput = boutiqueData.categorie || boutiqueData.category;
      if (!boutiqueData.nom_boutique || !categoryInput) {
        return res.status(400).json({
          success: false,
          message: 'Champs requis manquants: nom_boutique, categorie',
        });
      }

      var userId = (user && user._id) || boutiqueData.user;
      if (!userId) {
        return res.status(400).json({
          success: false,
          message: 'Utilisateur non identifié',
        });
      }

      var images = sanitizeImageArray(boutiqueData.images, 'logo');
      var headerImages = sanitizeImageArray(boutiqueData.header_images, 'banner');
      var isFreePlan = boutiqueData.plan === 'gratuit';
      var isPendiente = true;
      var isActive = isFreePlan ? true : false;

      if (isFreePlan && images.length === 0) {
        images = [
          {
            url: 'https://res.cloudinary.com/dfjipgj2o/image/upload/q_auto/f_auto/v1775747960/boutique_to7oea.jpg',
            public_id: 'default_logo_free',
          },
        ];
      }

      if (!isFreePlan && images.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Au moins une image est requise pour les boutiques payantes',
        });
      }

      if (boutiqueData.domaine_boutique) {
        var existingBoutique = await Boutique.findOne({
          domaine_boutique: boutiqueData.domaine_boutique.trim(),
        });
        if (existingBoutique) {
          return res.status(400).json({
            success: false,
            message: 'Ce domaine est déjà utilisé',
          });
        }
      }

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

      var slugBase = boutiqueData.domaine_boutique || boutiqueData.nom_boutique;
      var slug = generateUniqueSlug(slugBase);
      var domaineBoutique = (boutiqueData.domaine_boutique || '').trim() || slug;

      var descriptionValue =
        typeof boutiqueData.description_boutique === 'string' &&
        boutiqueData.description_boutique.trim() !== ''
          ? boutiqueData.description_boutique.trim()
          : 'Description de la boutique';

      var dateDebut = boutiqueData.date_debut ? new Date(boutiqueData.date_debut) : new Date();
      var dateFin = isFreePlan
        ? computeSubscriptionEndDate(
            dateDebut,
            boutiqueData.plan,
            boutiqueData.duree_abonnement,
            boutiqueData.mois_offerts
          )
        : null;

      var newBoutique = new Boutique({
        user: userId,
        category: boutiquesCategory._id,
        categorie: String(categoryInput),
        subCategory: boutiqueData.subCategory || 'boutiques',
        articleType: boutiqueData.articleType || '',
        nom_boutique: boutiqueData.nom_boutique.trim(),
        domaine_boutique: domaineBoutique,
        slug: slug,
        slogan_boutique: (boutiqueData.slogan_boutique || '').trim(),
        description_boutique: descriptionValue,
        images: images,
        header_images: headerImages,
        plan: boutiqueData.plan || 'gratuit',
        duree_abonnement: boutiqueData.duree_abonnement || '1mois',
        date_debut: dateDebut,
        date_fin: dateFin,
        proprietaire: boutiqueData.proprietaire || {},
        paymentMethods: sanitizePaymentMethods(boutiqueData.paymentMethods),
        reseaux_sociaux: boutiqueData.reseaux_sociaux || {},
        couleur_theme: boutiqueData.couleur_theme || '#2563eb',
        montant_initial: Number(boutiqueData.montant_initial) || 0,
        mois_offerts: Number(boutiqueData.mois_offerts) || 0,
        montant_ttc: Number(boutiqueData.montant_ttc) || 0,
        methode_paiement: isFreePlan ? '' : boutiqueData.methode_paiement || '',
        client_nom: (boutiqueData.client_nom || '').trim(),
        client_telephone: (boutiqueData.client_telephone || '').trim(),
        pendiente: isPendiente,
        isActive: isActive,
      });

      await newBoutique.save();

      var successMessage = isFreePlan
        ? 'Votre boutique gratuite a été créée. Elle sera visible après validation par un administrateur.'
        : 'Votre boutique a été créée. Elle sera activée après validation et confirmation de paiement.';

      res.status(201).json({
        success: true,
        message: successMessage,
        boutique: newBoutique,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  updateBoutique: async function (req, res) {
    try {
      var id = req.params.boutiqueId;
      var updateData = req.body || {};
      var user = req.user;

      var boutique = await Boutique.findById(id);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isAdmin = user.role === 'admin' || user.role === 'moderator';
      if (boutique.user.toString() !== user._id.toString() && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      if (updateData.images !== undefined) {
        boutique.images = sanitizeImageArray(updateData.images, 'logo');
      }
      if (updateData.header_images !== undefined) {
        boutique.header_images = sanitizeImageArray(updateData.header_images, 'banner');
      }
      if (updateData.paymentMethods !== undefined) {
        boutique.paymentMethods = sanitizePaymentMethods(updateData.paymentMethods);
      }

      var directFields = [
        'nom_boutique',
        'slogan_boutique',
        'description_boutique',
        'subCategory',
        'articleType',
        'plan',
        'duree_abonnement',
        'date_debut',
        'date_fin',
        'proprietaire',
        'reseaux_sociaux',
        'couleur_theme',
        'montant_initial',
        'mois_offerts',
        'montant_ttc',
        'methode_paiement',
        'client_nom',
        'client_telephone',
      ];

      directFields.forEach(function (field) {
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

  deleteBoutique: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var userId = req.user._id;
      var userRole = req.user.role;

      var boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isOwner = boutique.user.toString() === userId.toString();
      var isAdmin = userRole === 'admin' || userRole === 'moderator';

      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          success: false,
          message: 'Non autorisé à supprimer cette boutique',
        });
      }

      var deletionErrors = [];

      var products = await BoutiqueProduct.find({ boutique: boutiqueId });
      if (products.length > 0) {
        for (var i = 0; i < products.length; i++) {
          var product = products[i];
          if (product.images && product.images.length > 0) {
            for (var j = 0; j < product.images.length; j++) {
              var prodImg = product.images[j];
              if (prodImg.public_id) {
                try {
                  await cloudinary.uploader.destroy(prodImg.public_id);
                } catch (err) {
                  deletionErrors.push('Produit ' + product._id + ': ' + err.message);
                }
              }
            }
          }
          await BoutiqueProduct.findByIdAndDelete(product._id);
        }
      }

      var allImages = []
        .concat(boutique.images || [])
        .concat(boutique.header_images || []);

      for (var k = 0; k < allImages.length; k++) {
        var img = allImages[k];
        if (img && img.public_id) {
          try {
            await cloudinary.uploader.destroy(img.public_id);
          } catch (err) {
            deletionErrors.push('Image: ' + err.message);
          }
        }
      }

      if (boutique.followers && boutique.followers.length > 0) {
        try {
          await User.updateMany(
            { _id: { $in: boutique.followers } },
            { $pull: { followingBoutiques: boutiqueId } }
          );
        } catch (err) {
          deletionErrors.push('Followers: ' + err.message);
        }
      }

      if (boutique.likes && boutique.likes.length > 0) {
        try {
          await User.updateMany(
            { _id: { $in: boutique.likes } },
            { $pull: { likedBoutiques: boutiqueId } }
          );
        } catch (err) {
          deletionErrors.push('Likes: ' + err.message);
        }
      }

      await Boutique.findByIdAndDelete(boutiqueId);

      res.json({
        success: true,
        message:
          deletionErrors.length > 0
            ? 'Boutique supprimée avec avertissements: ' + deletionErrors.join(', ')
            : 'Boutique supprimée avec succès',
        deletedBoutiqueId: boutiqueId,
        deletedProductsCount: products.length,
        warnings: deletionErrors.length > 0 ? deletionErrors : undefined,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // 6. RUTAS DE IMÁGENES DE CABECERA
  // ============================================
  updateBoutiqueHeaderImages: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var rawHeaders = req.body.header_images || req.body.images || [];
      var user = req.user;

      if (!user) {
        return res.status(401).json({ success: false, message: 'Utilisateur non authentifié' });
      }

      var boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isAdmin = user.role === 'admin' || user.role === 'moderator';
      if (boutique.user.toString() !== user._id.toString() && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      if (!Array.isArray(rawHeaders)) {
        return res.status(400).json({
          success: false,
          message: 'header_images doit être un tableau',
        });
      }

      if (rawHeaders.some(function (img) { return img && img.file; })) {
        return res.status(400).json({
          success: false,
          message: "Les images doivent être téléchargées avant d'être envoyées au serveur",
        });
      }

      boutique.header_images = sanitizeImageArray(rawHeaders, 'banner');
      await boutique.save();

      res.json({
        success: true,
        message: 'Images de fond mises à jour',
        header_images: boutique.header_images,
        boutique: boutique,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  deleteBoutiqueHeaderImage: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var imageId = req.params.imageId;
      var user = req.user;

      if (!user) {
        return res.status(401).json({ success: false, message: 'Utilisateur non authentifié' });
      }

      var boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isAdmin = user.role === 'admin' || user.role === 'moderator';
      if (boutique.user.toString() !== user._id.toString() && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Non autorisé' });
      }

      var currentHeaders = Array.isArray(boutique.header_images) ? boutique.header_images : [];
      var target = currentHeaders.find(function (img, idx) {
        return (
          (img._id && img._id.toString() === imageId) ||
          img.public_id === imageId ||
          String(idx) === String(imageId)
        );
      });

      if (!target) {
        return res.status(404).json({ success: false, message: 'Image de fond non trouvée' });
      }

      if (target.public_id) {
        try {
          await cloudinary.uploader.destroy(target.public_id);
        } catch (err) {
          console.error('Error borrando header en Cloudinary:', err.message);
        }
      }

      boutique.header_images = currentHeaders.filter(function (img, idx) {
        var matchesId = img._id && img._id.toString() === imageId;
        var matchesPublicId = img.public_id && img.public_id === imageId;
        var matchesIndex = String(idx) === String(imageId);
        return !matchesId && !matchesPublicId && !matchesIndex;
      });

      await boutique.save();

      res.json({
        success: true,
        message: 'Image de fond supprimée',
        header_images: boutique.header_images,
        boutique: boutique,
      });
    } catch (error) {
      res.status(500).json({ success: false, message: error.message });
    }
  },

  // ============================================
  // 7. RUTAS DE INTERACCIÓN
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

      var alreadyFollowing = boutique.followers.some(function (id) {
        return id.toString() === userId.toString();
      });

      if (alreadyFollowing) {
        boutique.followers = boutique.followers.filter(function (id) {
          return id.toString() !== userId.toString();
        });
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

  likeBoutique: async function (req, res) {
    try {
      var userId = req.user._id;
      var boutiqueId = req.params.boutiqueId;

      var boutique = await Boutique.findById(boutiqueId);
      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      if (!boutique.likes) boutique.likes = [];

      var alreadyLiked = boutique.likes.some(function (id) {
        return id.toString() === userId.toString();
      });

      if (alreadyLiked) {
        boutique.likes = boutique.likes.filter(function (id) {
          return id.toString() !== userId.toString();
        });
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

  addView: async function (req, res) {
    try {
      var boutiqueId = req.params.boutiqueId;
      var userId = req.user ? req.user._id : null;
      var ip = req.ip || (req.connection && req.connection.remoteAddress);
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

      var existingView = boutique.viewHistory.find(function (v) {
        return v.viewerId === viewerId;
      });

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
  // 8. RUTA PÚBLICA POR ID
  // ============================================
  getBoutique: async function (req, res) {
    try {
      var id = req.params.id;
      var userId = req.user ? req.user._id : null;
      var userRole = req.user ? req.user.role : null;

      var boutique = await Boutique.findById(id)
        .populate('user', 'name username avatar email mobile')
        .lean();

      if (!boutique) {
        return res.status(404).json({ success: false, message: 'Boutique non trouvée' });
      }

      var isAdmin = userRole === 'admin' || userRole === 'moderator';
      var isOwner =
        userId && boutique.user && boutique.user._id.toString() === userId.toString();

      if (boutique.pendiente === true && !isAdmin && !isOwner) {
        return res.status(403).json({
          success: false,
          message: 'Cette boutique est en attente de validation.',
        });
      }

      if (boutique.isActive === false && boutique.pendiente === false && !isAdmin && !isOwner) {
        return res.status(403).json({
          success: false,
          message: "Cette boutique n'est pas encore active.",
        });
      }

      var followersCount = (boutique.followers || []).length;
      var likesCount = (boutique.likes || []).length;
      var produitsCount = (boutique.stats && boutique.stats.produits) || 0;

      var isFollowing = userId
        ? (boutique.followers || []).some(function (f) {
            return f.toString() === userId.toString();
          })
        : false;
      var isLiked = userId
        ? (boutique.likes || []).some(function (l) {
            return l.toString() === userId.toString();
          })
        : false;

      res.json({
        success: true,
        boutique: {
          ...boutique,
          followersCount: followersCount,
          likesCount: likesCount,
          stats: {
            ...(boutique.stats || {}),
            produits: produitsCount,
          },
          isFollowing: isFollowing,
          isLiked: isLiked,
        },
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Erreur lors de la récupération de la boutique',
        error: error.message,
      });
    }
  },
















};

module.exports = boutiqueCtrl;