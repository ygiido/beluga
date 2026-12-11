const { mongoose } = require('./db');

const userSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    wallet: { type: Number, default: 1000 },
    bank: { type: Number, default: 0 },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    rep: { type: Number, default: 0 },
    bio: { type: String, default: 'Henüz bir biyografi yazılmadı.' },
    married_to: { type: String, default: null },
    marriage_date: { type: String, default: null },
    last_daily: { type: Number, default: 0 },
    last_work: { type: Number, default: 0 },
    last_rob: { type: Number, default: 0 },
    last_rep: { type: Number, default: 0 }
  },
  { versionKey: false }
);

const User = mongoose.models.User || mongoose.model('User', userSchema);

async function getUser(userId) {
  return User.findOneAndUpdate(
    { id: userId },
    { $setOnInsert: { id: userId, wallet: 1000 } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  ).lean();
}

async function updateUserData(userId, fields) {
  const keys = Object.keys(fields);
  if (keys.length === 0) return getUser(userId);

  return User.findOneAndUpdate(
    { id: userId },
    {
      $set: fields,
      $setOnInsert: { id: userId }
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  ).lean();
}

async function addMoney(userId, amount, target = 'wallet') {
  await getUser(userId);
  const col = target === 'bank' ? 'bank' : 'wallet';
  return User.findOneAndUpdate(
    { id: userId },
    { $inc: { [col]: Math.floor(amount) } },
    { returnDocument: 'after' }
  ).lean();
}

async function removeMoney(userId, amount, target = 'wallet') {
  await getUser(userId);
  const col = target === 'bank' ? 'bank' : 'wallet';
  return User.findOneAndUpdate(
    { id: userId },
    [
      {
        $set: {
          [col]: {
            $max: [0, { $subtract: [`$${col}`, Math.floor(amount)] }]
          }
        }
      }
    ],
    { returnDocument: 'after', updatePipeline: true }
  ).lean();
}

async function addXp(userId, amount) {
  const user = await getUser(userId);
  let newXp = user.xp + amount;
  let newLevel = user.level;

  // Basit ve tatmin edici formül: seviye atlamak için level * 100 XP gerekir
  let requiredXp = newLevel * 100;
  let leveledUp = false;

  while (newXp >= requiredXp) {
    newXp -= requiredXp;
    newLevel += 1;
    requiredXp = newLevel * 100;
    leveledUp = true;
  }

  await updateUserData(userId, { xp: newXp, level: newLevel });
  return { leveledUp, newLevel, newXp };
}

async function setBio(userId, bio) {
  await getUser(userId);
  return updateUserData(userId, { bio });
}

async function marry(user1Id, user2Id) {
  await Promise.all([getUser(user1Id), getUser(user2Id)]);
  const now = new Date().toLocaleDateString('tr-TR');
  await Promise.all([
    updateUserData(user1Id, { married_to: user2Id, marriage_date: now }),
    updateUserData(user2Id, { married_to: user1Id, marriage_date: now })
  ]);
}

async function divorce(userId) {
  const user = await getUser(userId);
  if (!user || !user.married_to) return null;
  const partnerId = user.married_to;
  await Promise.all([
    updateUserData(userId, { married_to: null, marriage_date: null }),
    updateUserData(partnerId, { married_to: null, marriage_date: null })
  ]);
  return partnerId;
}

async function getLeaderboard(limit = 10, type = 'wealth') {
  if (type === 'wealth') {
    return User.aggregate([
      {
        $addFields: {
          total: { $add: ['$wallet', '$bank'] }
        }
      },
      { $sort: { total: -1 } },
      { $limit: limit },
      { $project: { _id: 0, id: 1, wallet: 1, bank: 1, total: 1 } }
    ]);
  } else if (type === 'level') {
    return User.find({}, { _id: 0, id: 1, level: 1, xp: 1 })
      .sort({ level: -1, xp: -1 })
      .limit(limit)
      .lean();
  } else if (type === 'rep') {
    return User.find({}, { _id: 0, id: 1, rep: 1 })
      .sort({ rep: -1 })
      .limit(limit)
      .lean();
  }
  return [];
}

module.exports = {
  User,
  getUser,
  updateUserData,
  addMoney,
  removeMoney,
  addXp,
  setBio,
  marry,
  divorce,
  getLeaderboard
};
