const { Events } = require('discord.js');
const { Ticket } = require('../database/models');

module.exports = {
  name: Events.GuildDelete,
  async execute(guild, client) {
    console.log(`➖ [GuildDelete] Sunucudan çıkarıldı: ${guild.name || guild.id} (${guild.id}) — Kalan: ${client.guilds.cache.size}`);
    try {
      await Ticket.updateMany(
        { guildId: guild.id, status: 'open' },
        {
          $set: {
            status: 'closed',
            closeReason: 'Bot sunucudan çıkarıldı',
            closedAt: new Date()
          }
        }
      );
    } catch (err) {
      console.error('⚠️ [GuildDelete Temizlik Hatası]:', err.message);
    }
  }
};
