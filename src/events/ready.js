const { Events, ActivityType } = require('discord.js');
const { PRESENCE_TEXT } = require('../config');
const { registerGlobalCommands } = require('../handlers/commandHandler');
const { runBackgroundChecks } = require('../utils/ticketManager');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`🤖 ${client.user.tag} çevrimiçi! (Sunucu sayısı: ${client.guilds.cache.size})`);

    client.user.setPresence({
      activities: [{ name: PRESENCE_TEXT, type: ActivityType.Playing }],
      status: 'online'
    });

    await registerGlobalCommands(client, client.slashCommandsArray || []);

    // Premium SLA & Otomatik Kapatma kontrol döngüsü (5 dk'da bir)
    setInterval(() => runBackgroundChecks(client), 5 * 60 * 1000);
  }
};
