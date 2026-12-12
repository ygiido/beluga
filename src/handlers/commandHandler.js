const fs = require('fs');
const path = require('path');
const { REST, Routes } = require('discord.js');

function loadCommands(client) {
  const commandsPath = path.join(__dirname, '../commands');
  if (!fs.existsSync(commandsPath)) return [];

  const files = fs.readdirSync(commandsPath).filter(f => f.endsWith('.js'));
  const commandsArray = [];

  for (const file of files) {
    const command = require(path.join(commandsPath, file));
    if (!command.data || !command.execute) continue;
    client.commands.set(command.data.name, command);
    commandsArray.push(command.data.toJSON());
  }

  console.log(`⚡ [Commands] ${client.commands.size} adet slash komut yüklendi.`);
  return commandsArray;
}

async function registerGlobalCommands(client, commandsArray) {
  if (!process.env.DISCORD_TOKEN) return;
  const rest = new REST().setToken(process.env.DISCORD_TOKEN);

  try {
    // 1. Public bot uyumu için tüm komutları global kaydet
    await rest.put(Routes.applicationCommands(client.user.id), { body: commandsArray });
    console.log(`🌍 [Slash] ${commandsArray.length} komut global olarak kaydedildi.`);

    // 2. Çift görünmemesi için eski guild-bazlı komutları temizle
    for (const [, guild] of client.guilds.cache) {
      await rest.put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: [] }).catch(() => null);
    }
  } catch (err) {
    console.error('❌ [Slash] Komut kayıt hatası:', err.message);
  }
}

module.exports = {
  loadCommands,
  registerGlobalCommands
};
