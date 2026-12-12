const { Events, ActivityType } = require('discord.js');
const { PRESENCE_TEXT } = require('../config');
const { registerGlobalCommands } = require('../handlers/commandHandler');
const { runBackgroundChecks } = require('../utils/ticketManager');

function applyPresence(client) {
  if (!client.user) return;
  client.user.setPresence({
    activities: [{ name: PRESENCE_TEXT, type: ActivityType.Playing }],
    status: 'online'
  });
}

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`🤖 ${client.user.tag} çevrimiçi! (Sunucu sayısı: ${client.guilds.cache.size})`);

    applyPresence(client);

    // Discord bağlantı yenilemelerinde (ShardResume) ve her 10 dk'da bir durumu tazele
    client.on(Events.ShardResume, () => applyPresence(client));
    setInterval(() => applyPresence(client), 10 * 60 * 1000);

    await registerGlobalCommands(client, client.slashCommandsArray || []);

    // SLA & Otomatik Kapatma kontrol döngüsü (5 dk'da bir)
    setInterval(() => runBackgroundChecks(client), 5 * 60 * 1000);
  }
};
