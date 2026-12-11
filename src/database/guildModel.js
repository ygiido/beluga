const { mongoose } = require('./db');

const guildSettingsSchema = new mongoose.Schema(
  {
    guild_id: { type: String, required: true, unique: true, index: true },
    confession_channel: { type: String, default: null },
    game_channel: { type: String, default: null }
  },
  { versionKey: false }
);

const GuildSettings =
  mongoose.models.GuildSettings || mongoose.model('GuildSettings', guildSettingsSchema);

async function getGuild(guildId) {
  return GuildSettings.findOneAndUpdate(
    { guild_id: guildId },
    { $setOnInsert: { guild_id: guildId } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  ).lean();
}

async function setConfessionChannel(guildId, channelId) {
  return GuildSettings.findOneAndUpdate(
    { guild_id: guildId },
    {
      $set: { confession_channel: channelId },
      $setOnInsert: { guild_id: guildId }
    },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  ).lean();
}

module.exports = {
  GuildSettings,
  getGuild,
  setConfessionChannel
};
