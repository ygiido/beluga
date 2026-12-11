require('dotenv').config();
const { Client, GatewayIntentBits, Events, ActivityType, REST, Routes } = require('discord.js');

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});

client.once(Events.ClientReady, async readyClient => {
  console.log(`🐋 ${readyClient.user.tag} çevrimiçi! (Sunucu sayısı: ${readyClient.guilds.cache.size})`);

  // Oynuyor durumu
  readyClient.user.setPresence({
    activities: [{ name: 'made by ygiido', type: ActivityType.Playing }],
    status: 'online'
  });

  // Eski slash komutlarını Discord'dan tamamen temizle
  try {
    const rest = new REST().setToken(process.env.DISCORD_TOKEN);
    await rest.put(Routes.applicationCommands(readyClient.user.id), { body: [] });
    for (const [, guild] of readyClient.guilds.cache) {
      await rest.put(Routes.applicationGuildCommands(readyClient.user.id, guild.id), { body: [] });
    }
    console.log('🧹 Eski slash komutları temizlendi.');
  } catch (err) {
    console.error('⚠️ Komut temizleme hatası:', err.message);
  }
});

process.on('unhandledRejection', reason => {
  console.error('⚠️ [unhandledRejection]:', reason);
});

process.on('uncaughtException', err => {
  console.error('💥 [uncaughtException]:', err);
});

function shutdown(signal) {
  console.log(`🛑 [${signal}] Bot kapatılıyor...`);
  client.destroy();
  process.exit(0);
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

if (!process.env.DISCORD_TOKEN) {
  console.error('⚠️ DISCORD_TOKEN tanımlanmadı.');
  process.exit(1);
}

client.login(process.env.DISCORD_TOKEN).catch(err => {
  console.error('❌ Bot giriş hatası:', err.message);
  process.exit(1);
});
