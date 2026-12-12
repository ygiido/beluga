require('dotenv').config();
const fs = require('fs');
const path = require('path');
const http = require('http');
const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  Options
} = require('discord.js');

const { mongoose, connectDatabase, isDatabaseConnected } = require('./database/db');
const { loadCommands } = require('./handlers/commandHandler');

// Public ölçek ve düşük RAM için sıkı önbellek limitleri
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages
  ],
  partials: [
    Partials.Channel,
    Partials.Message,
    Partials.User,
    Partials.GuildMember
  ],
  makeCache: Options.cacheWithLimits({
    ...Options.DefaultMakeCacheSettings,
    MessageManager: 20,
    PresenceManager: 0,
    ReactionManager: 0,
    StageInstanceManager: 0,
    VoiceStateManager: 0,
    GuildScheduledEventManager: 0
  })
});

client.commands = new Collection();
client.pendingDmMessages = new Map();

// Süresi dolan geçici DM seçimlerini temizle (5 dk TTL)
setInterval(() => {
  const now = Date.now();
  for (const [uid, entry] of client.pendingDmMessages.entries()) {
    if (entry.expiresAt <= now) client.pendingDmMessages.delete(uid);
  }
}, 60 * 1000);

// Komutları ve Olayları Yükle
client.slashCommandsArray = loadCommands(client);

const eventsPath = path.join(__dirname, 'events');
for (const file of fs.readdirSync(eventsPath).filter(f => f.endsWith('.js'))) {
  const event = require(path.join(eventsPath, file));
  if (!event.name || !event.execute) continue;
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
}

// Sağlık kontrolü HTTP sunucusu (Port 3001 - memur-husnu 3000'e dokunmaz)
const PORT = Number(process.env.PORT) || 3001;
const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/health') {
    const body = JSON.stringify({
      status: 'ok',
      bot: client.isReady() ? client.user.tag : 'starting',
      database: isDatabaseConnected() ? 'connected' : 'disconnected',
      guilds: client.guilds.cache.size,
      uptimeSeconds: Math.floor(process.uptime())
    });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return req.method === 'HEAD' ? res.end() : res.end(body);
  }
  res.writeHead(404);
  res.end();
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`🌐 [HTTP] Sağlık sunucusu 127.0.0.1:${PORT} adresinde aktif.`);
});

process.on('unhandledRejection', reason => {
  console.error('⚠️ [unhandledRejection]:', reason);
});

process.on('uncaughtException', err => {
  console.error('💥 [uncaughtException]:', err);
});

async function shutdown(signal) {
  console.log(`🛑 [${signal}] Rıfkı Abi kapatılıyor...`);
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

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

async function start() {
  try {
    await connectDatabase();
  } catch (err) {
    console.error('❌ [MongoDB] Başlangıç bağlantı hatası:', err.message);
    process.exit(1);
  }

  if (!process.env.DISCORD_TOKEN) {
    console.error('⚠️ DISCORD_TOKEN tanımlanmadı.');
    process.exit(1);
  }

  await client.login(process.env.DISCORD_TOKEN);
}

start().catch(err => {
  console.error('❌ Başlatma hatası:', err.message);
  process.exit(1);
});
