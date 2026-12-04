const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    fullname: {
        type: String,
        trim: true,
        maxlength: 25
    }, // Nombre completo del usuario para perfil y pedidos del carrito

    username: {
        type: String,
        required: true,
        trim: true,
        maxlength: 25,
        unique: true
    }, // Nombre de usuario único en la plataforma

    email: {
        type: String,
        required: true,
        trim: true,
        unique: true,
        lowercase: true
    }, // Correo electrónico único para acceso, avisos y recibos de Chargily

    password: {
        type: String,
        required: true
    }, // Contraseña encriptada del usuario

    role: {
        type: String,
        enum: ['user', 'moderator', 'admin'],
        default: 'user'
    }, // Rol del sistema (corregido de 'admin' a 'user' para evitar riesgos de seguridad al registrarse)

    assignedCategories: {
        type: [String],
        default: [],
        index: true
    }, // Categorías asignadas si el usuario tiene rol de moderador

    assignedSubCategories: {
        type: [String],
        default: [],
        index: true
    }, // Subcategorías asignadas si el usuario tiene rol de moderador

    avatar: {
        type: String,
        default: 'https://res.cloudinary.com/dfjipgj2o/image/upload/v1777252420/ReghaïaCommerce8_cqqk5n.png'
    }, // Foto de perfil del usuario en Cloudinary

    language: {
        type: String,
        enum: ['fr', 'ar', 'en'],
        default: 'fr'
    }, // Idioma preferido de la interfaz

    mobile: {
        type: String,
        default: ''
    }, // Teléfono principal para llamadas, WhatsApp y confirmación de pedidos

    address: {
        type: String,
        default: ''
    }, // Dirección habitual del usuario para entregas del carrito

    wilaya: {
        type: String,
        default: '',
        index: true
    }, // Wilaya del usuario para sugerir tiendas cercanas y calcular envíos

    commune: {
        type: String,
        default: ''
    }, // Comuna del usuario para entregas locales rápidas

    story: {
        type: String,
        default: '',
        maxlength: 200
    }, // Nota corta o estado del perfil

    website: {
        type: String,
        default: ''
    }, // Enlace web externo opcional

    isVerified: {
        type: Boolean,
        default: false
    }, // Indica si la cuenta del usuario está verificada

    isActive: {
        type: Boolean,
        default: true
    }, // Indica si la cuenta está habilitada

    isBlocked: {
        type: Boolean,
        default: false
    }, // Bloquea el acceso o publicaciones si infringe normas

    isPro: {
        type: Boolean,
        default: false
    }, // Ventajas PRO activas (corregido de true a false para no darlas gratis por defecto)

    proExpiryDate: {
        type: Date,
        default: null,
        index: true
    }, // Fecha de vencimiento de ventajas PRO; el Cron Job la revisa para desactivar isPro

    lastChargilyCheckoutId: {
        type: String,
        default: null
    }, // Último ID de checkout de Chargily asociado al usuario para trazabilidad

    blockDetails: {
        reason: { type: String, default: null },
        description: { type: String, default: null },
        blockDate: { type: Date, default: null },
        blockExpiryDate: { type: Date, default: null },
        blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'user', default: null }
    }, // Detalles administrativos cuando una cuenta es bloqueada

    profileViews: [{
        user: { type: mongoose.Types.ObjectId, ref: 'user' },
        viewedAt: { type: Date, default: Date.now }
    }], // Registro de visitas recientes al perfil

    profileViewsCount: {
        type: Number,
        default: 0
    }, // Contador total de visitas al perfil

    savedVideos: [{
        type: mongoose.Types.ObjectId,
        ref: 'Video'
    }], // Videos guardados por el usuario

    followers: [{
        type: mongoose.Types.ObjectId,
        ref: 'user'
    }], // Seguidores del usuario

    following: [{
        type: mongoose.Types.ObjectId,
        ref: 'user'
    }], // Usuarios a los que sigue

    saved: [{
        type: mongoose.Types.ObjectId,
        ref: 'user'
    }], // Elementos o perfiles guardados

    bio: {
        type: String,
        default: ''
    } // Biografía corta del usuario
}, {
    timestamps: true
});

userSchema.index({ role: 1, isActive: 1 });
userSchema.index({ assignedCategories: 1 });
userSchema.index({ assignedSubCategories: 1 });
userSchema.index({ username: 1 });
userSchema.index({ email: 1 });

userSchema.methods.canModerate = function(categorySlug, subCategorySlug = null) {
    if (this.role === 'admin') return true;
    if (this.role === 'moderator') {
        if (subCategorySlug && this.assignedSubCategories.includes(subCategorySlug)) {
            return true;
        }
        if (categorySlug && this.assignedCategories.includes(categorySlug)) {
            return true;
        }
    }
    return false;
};

userSchema.methods.getAssignedData = function() {
    return {
        categories: this.assignedCategories,
        subCategories: this.assignedSubCategories
    };
};

module.exports = mongoose.model('user', userSchema);