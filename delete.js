
// node delete.js

require('dotenv').config();

const mongoose = require('mongoose');
const Category = require('./models/categoryModel');

const DB_NAME = 'zemzemvoyage';

async function deleteAllCategories() {
  try {
    const mongoURI = process.env.MONGODB_URI;

    if (!mongoURI) {
      throw new Error('MONGODB_URI no está configurada en el archivo .env');
    }

    console.log('====================================');
    console.log('   ELIMINAR TODAS LAS CATEGORÍAS');
    console.log('====================================');

    // Conectar a MongoDB
    await mongoose.connect(mongoURI, {
      dbName: DB_NAME,
      autoIndex: false
    });

    console.log('✅ Conectado a MongoDB');
    console.log(`📁 Base de datos: ${DB_NAME}`);

    // Comprobar si existe la colección
    const collections = await mongoose.connection.db
      .listCollections({ name: Category.collection.collectionName })
      .toArray();

    if (collections.length === 0) {
      console.log('⚠️ La colección categories no existe.');
      return;
    }

    // Contar categorías antes de eliminar
    const total = await Category.countDocuments();

    console.log(`📊 Categorías encontradas: ${total}`);

    // Eliminar la colección completa y todos sus índices
    await Category.collection.drop();

    console.log('====================================');
    console.log('✅ COLECCIÓN ELIMINADA CORRECTAMENTE');
    console.log(`🗑️ Categorías eliminadas: ${total}`);
    console.log('🗑️ Índices antiguos eliminados');
    console.log('====================================');

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exitCode = 1;

  } finally {
    await mongoose.disconnect();
    console.log('🔌 Conexión MongoDB cerrada');
  }
}

deleteAllCategories();
