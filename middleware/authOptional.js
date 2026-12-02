// 📂 middleware/authOptional.js
const Users = require('../models/userModel');
const jwt = require('jsonwebtoken');

const authOptional = async (req, res, next) => {
  try {
    const headerToken = req.header('Authorization') || req.header('authorization');

    // ✅ Blindaje 1: sin token, undefined literal, null literal, string vacío
    if (
      !headerToken ||
      headerToken === 'undefined' ||
      headerToken === 'null' ||
      headerToken.trim() === ''
    ) {
      req.user = null;
      return next();   // anónimo silencioso
    }

    // ✅ Detectar "Bearer " opcional
    let token = headerToken.trim();
    if (token.toLowerCase().startsWith('bearer ')) {
      token = token.slice(7).trim();
    }

    // ✅ Blindaje 2: si después de limpiar sigue siendo basura, anónimo
    if (!token || token === 'undefined' || token === 'null') {
      req.user = null;
      return next();
    }

    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    const user = await Users.findById(decoded.id).select('-password');

    if (!user) {
      req.user = null;
      return next();
    }

    req.user = {
      _id: user._id,
      username: user.username,
      email: user.email,
      role: user.role || 'user',
      avatar: user.avatar,
    };

    return next();
  } catch (err) {
    console.warn('⚠️ authOptional: token inválido →', err.message);
    req.user = null;
    return next();
  }
};

module.exports = authOptional;