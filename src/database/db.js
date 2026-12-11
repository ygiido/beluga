const mongoose = require('mongoose');

mongoose.set('strictQuery', true);

mongoose.connection.on('connected', () => {
  console.log('🍃 [MongoDB] rifki_abi_db bağlantısı aktif.');
});

mongoose.connection.on('error', err => {
  console.error('❌ [MongoDB] Bağlantı hatası:', err.message);
});

const blockedUserSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    blockedAt: { type: Date, default: Date.now }
  },
  { versionKey: false }
);

const pingContextSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    channelId: { type: String, required: true },
    channelName: { type: String, required: true },
    content: { type: String, default: '' },
    attachments: { type: [String], default: [] },
    createdAt: { type: Date, default: Date.now }
  },
  { versionKey: false }
);

const BlockedUser =
  mongoose.models.BlockedUser || mongoose.model('BlockedUser', blockedUserSchema);
const PingContext =
  mongoose.models.PingContext || mongoose.model('PingContext', pingContextSchema);

async function connectDatabase() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGO_URI tanımlanmadı. Lütfen .env dosyasını kontrol edin.');
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
}

async function isUserBlocked(userId) {
  const doc = await BlockedUser.findOne({ userId }).lean();
  return Boolean(doc);
}

async function blockUser(userId) {
  await BlockedUser.findOneAndUpdate(
    { userId },
    { $set: { userId, blockedAt: new Date() } },
    { upsert: true, returnDocument: 'after' }
  );
}

async function unblockUser(userId) {
  await BlockedUser.deleteOne({ userId });
}

async function savePingContext(userId, data) {
  await PingContext.findOneAndUpdate(
    { userId },
    {
      $set: {
        userId,
        channelId: data.channelId,
        channelName: data.channelName,
        content: data.content || '',
        attachments: data.attachments || [],
        createdAt: new Date()
      }
    },
    { upsert: true, returnDocument: 'after' }
  );
}

async function popPingContext(userId) {
  return PingContext.findOneAndDelete({ userId }).lean();
}

module.exports = {
  mongoose,
  connectDatabase,
  isUserBlocked,
  blockUser,
  unblockUser,
  savePingContext,
  popPingContext
};
