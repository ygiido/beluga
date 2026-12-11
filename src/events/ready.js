const { Events, ActivityType } = require('discord.js');
const { registerCommands } = require('../handlers/commandHandler');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`🐋 ${client.user.tag} başarıyla çevrimiçi oldu!`);
    console.log(`🌐 Sunucu Sayısı: ${client.guilds.cache.size}`);

    // Zengin Discord Durumu
    client.user.setPresence({
      activities: [{ name: '🎮 /yardim | Eğlence & Oyunlar', type: ActivityType.Playing }],
      status: 'online'
    });

    // Slash komutlarını sunuculara anında kaydet
    await registerCommands(client, client.slashCommandsArray || []);
  }
};
