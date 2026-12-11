require('dotenv').config();
const http = require('http');
const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection
} = require('discord.js');

const { connectDatabase, isDatabaseConnected, mongoose } = require('./database/db');
const { loadEvents } = require('./handlers/eventHandler');
const { loadCommands } = require('./handlers/commandHandler');

// İstemci (Client) Tanımlama
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.User,
    Partials.GuildMember
  ]
});

// Koleksiyonlar
client.commands = new Collection();

// Olayları ve Komutları Yükle
loadEvents(client);
client.slashCommandsArray = loadCommands(client);

// HTTP Sağlık Kontrolü Sunucusu (Port 3000 memur-husnu'ya ait, varsayılan 3001)
const PORT = Number(process.env.PORT) || 3001;
const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  if (urlPath === '/' || urlPath === '/health') {
    const payload = JSON.stringify({
      status: 'ok',
      bot: client.isReady() ? client.user.tag : 'starting',
      database: isDatabaseConnected() ? 'connected' : 'disconnected',
      guilds: client.guilds.cache.size,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });

    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });

    // UptimeRobot varsayılan olarak HEAD isteği atar
    if (req.method === 'HEAD') {
      return res.end();
    }
    return res.end(payload);
  }

  res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
  if (req.method === 'HEAD') return res.end();
  return res.end(JSON.stringify({ status: 'not_found' }));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`🌐 [HTTP] Keep-Alive sunucusu 0.0.0.0:${PORT} adresinde dinleniyor.`);
});

// Hata Yakalayıcılar (Botun çökmesini önler)
process.on('unhandledRejection', reason => {
  console.error('⚠️ [Hata Yakalandı - unhandledRejection]:', reason);
});

process.on('uncaughtException', err => {
  console.error('💥 [Kritik Hata - uncaughtException]:', err);
});

// Render yeniden dağıtımlarında temiz kapanış
async function gracefulShutdown(signal) {
  console.log(`🛑 [${signal}] Bot kapatılıyor...`);
  server.close();
  try {
    client.destroy();
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  } catch (err) {
    console.error('Kapatma hatası:', err.message);
  }
  process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Veritabanına bağlan ve Botu Başlat
async function startBot() {
  try {
    await connectDatabase();
  } catch (err) {
    console.error('❌ [MongoDB] Başlangıç bağlantı hatası:', err.message);
    process.exit(1);
  }

  if (!process.env.DISCORD_TOKEN) {
    console.error('⚠️ DISCORD_TOKEN tanımlanmadı. Lütfen .env veya Render Environment Variables ayarlarını kontrol edin.');
    process.exit(1);
  }

  try {
    await client.login(process.env.DISCORD_TOKEN);
  } catch (err) {
    console.error('❌ Bot giriş hatası:', err.message);
    process.exit(1);
  }
}

startBot();
