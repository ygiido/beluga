const mongoose = require('mongoose');

mongoose.set('strictQuery', true);

mongoose.connection.on('connected', () => {
  console.log('🍃 [MongoDB] Veritabanına başarıyla bağlanıldı.');
});

mongoose.connection.on('error', err => {
  console.error('❌ [MongoDB] Bağlantı hatası:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️ [MongoDB] Bağlantı kesildi.');
});

async function connectDatabase() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGO_URI tanımlanmadı. Lütfen .env dosyasını kontrol edin.');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000
  });

  return mongoose.connection;
}

function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = {
  mongoose,
  connectDatabase,
  isDatabaseConnected
};
