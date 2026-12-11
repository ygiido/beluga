require('dotenv').config();
const {
  Client,
  GatewayIntentBits,
  Partials,
  Events,
  ActivityType,
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');

const {
  mongoose,
  connectDatabase,
  isUserBlocked,
  blockUser,
  unblockUser,
  savePingContext,
  popPingContext
} = require('./database/db');
const { buildUserDossier } = require('./utils/userAnalyzer');

// Sabit Hedef Bilgileri
const TARGET_GUILD_ID = process.env.TARGET_GUILD_ID || '1538928601951633599'; // MARTIANS
const TARGET_USER_ID = process.env.TARGET_USER_ID || '810509659559165992';    // ygiido

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.GuildVoiceStates
  ],
  partials: [
    Partials.Channel,
    Partials.Message,
    Partials.User,
    Partials.GuildMember
  ]
});

function mentionsTargetUser(message) {
  if (!message) return false;
  if (message.mentions?.users?.has(TARGET_USER_ID)) return true;
  if (typeof message.content === 'string') {
    if (message.content.includes(`<@${TARGET_USER_ID}>`) || message.content.includes(`<@!${TARGET_USER_ID}>`)) {
      return true;
    }
  }
  return false;
}

async function handleMartiansPing(message) {
  if (!message.guild || message.guild.id !== TARGET_GUILD_ID) return;
  if (!message.author || message.author.bot) return;
  if (message.author.id === TARGET_USER_ID) return; // ygiido kendi kendini etiketlerse dokunma
  if (!mentionsTargetUser(message)) return;

  const author = message.author;
  const channelName = message.channel?.name || 'bilinmeyen-kanal';
  const originalContent = message.content || '';
  const attachments = [...(message.attachments?.values() || [])].map(a => a.url);

  // 1. Mesajı kim olursa olsun anında sil
  try {
    await message.delete();
  } catch (err) {
    console.error(`⚠️ Mesaj silinemedi (#${channelName} - ${author.username}):`, err.message);
  }

  // Engelli kullanıcıysa sessizce çık
  if (await isUserBlocked(author.id)) return;

  // 2. Silinen etiket bağlamını MongoDB'ye kaydet (DM atınca ygiido'ya ek bilgi olarak gitsin)
  await savePingContext(author.id, {
    channelId: message.channel.id,
    channelName,
    content: originalContent,
    attachments
  }).catch(() => null);

  // 3. Etiketleyen kişiye DM gönder
  const dmEmbed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('📩 ygiido İletişim Hattı')
    .setDescription(
      `Merhaba **${author.username}**,\n\n` +
      `**MARTIANS** sunucusunda **ygiido** etiketlere kapalı olduğu için mesajın otomatik olarak silindi.\n\n` +
      `💬 **ygiido** ile iletişime geçmek istiyorsan mesajını **doğrudan buraya (bana DM olarak)** yazabilirsin — metin, fotoğraf veya dosya gönderebilirsin; ben kendisine eksiksiz şekilde ileteceğim.`
    )
    .setFooter({ text: 'Rıfkı Abi • Özel Sekreterlik Sistemi' })
    .setTimestamp();

  try {
    await author.send({ embeds: [dmEmbed] });
  } catch {
    // DM kapalıysa kanalda 10 saniye sonra silinen geçici bilgilendirme bırak
    try {
      const warn = await message.channel.send(
        `🔒 <@${author.id}>, **ygiido** etiketlere kapalı. İletişime geçmek için DM'lerini açıp bana (**Rıfkı Abi**) özel mesaj yazabilirsin.`
      );
      setTimeout(() => warn.delete().catch(() => null), 10000);
    } catch {
      // Kanal yazma yetkisi yoksa sessizce geç
    }
  }
}

client.once(Events.ClientReady, readyClient => {
  console.log(`🤖 ${readyClient.user.tag} çevrimiçi! (Sunucu sayısı: ${readyClient.guilds.cache.size})`);
  readyClient.user.setPresence({
    activities: [{ name: 'made by ygiido', type: ActivityType.Playing }],
    status: 'online'
  });
});

// Sunucu mesajları (Etiket Kalkanı) + DM mesajları (ygiido'ya İstihbarat & İletim)
client.on(Events.MessageCreate, async message => {
  try {
    if (message.partial) {
      message = await message.fetch().catch(() => message);
    }
    if (!message.author || message.author.bot) return;

    // 1. MARTIANS içi etiket kontrolü
    if (message.guild) {
      await handleMartiansPing(message);
      return;
    }

    // 2. DM mesajı geldi (Sekreterlik Köprüsü)
    if (message.author.id === TARGET_USER_ID) {
      // ygiido kendisi DM attığında hatırlatma
      return message.reply({
        content: '👋 Patron, gelen mesajlara cevap vermek için istihbarat kartlarının altındaki **`💬 Yanıtla`** butonunu kullanabilirsin.'
      }).catch(() => null);
    }

    // Engelli mi kontrol et
    const blocked = await isUserBlocked(message.author.id);
    if (blocked) {
      return message.reply({
        content: '🚫 Mesajın iletilemedi.'
      }).catch(() => null);
    }

    // Varsa sunucudaki son silinen etiket bağlamını çek
    const pingContext = await popPingContext(message.author.id).catch(() => null);

    // Detaylı istihbarat kartını hazırla ve ygiido'ya DM ile gönder
    const targetUser = await client.users.fetch(TARGET_USER_ID);
    const payload = await buildUserDossier({
      client,
      guildId: TARGET_GUILD_ID,
      dmMessage: message,
      pingContext,
      isBlocked: false
    });

    await targetUser.send(payload);

    // Gönderene onay mesajı
    const ackEmbed = new EmbedBuilder()
      .setColor(0x57F287)
      .setDescription('✅ Mesajın **ygiido**\'ya eksiksiz olarak iletildi. Yanıt geldiğinde sana buradan haber vereceğim.')
      .setTimestamp();

    await message.reply({ embeds: [ackEmbed] }).catch(() => null);
  } catch (err) {
    console.error('❌ [MessageCreate Hatası]:', err);
  }
});

// Mesaj düzenleyerek gizlice etiketleme girişimini de yakala
client.on(Events.MessageUpdate, async (_oldMessage, newMessage) => {
  try {
    if (newMessage.partial) {
      newMessage = await newMessage.fetch().catch(() => null);
    }
    if (!newMessage || !newMessage.guild) return;
    await handleMartiansPing(newMessage);
  } catch (err) {
    console.error('❌ [MessageUpdate Hatası]:', err);
  }
});

// ygiido'nun DM'deki [Yanıtla] ve [Engelle / Engeli Kaldır] butonları
client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.user.id !== TARGET_USER_ID) return;

    // 1. Yanıtla Butonu -> Modal aç
    if (interaction.isButton() && interaction.customId.startsWith('reply_dm_')) {
      const recipientId = interaction.customId.replace('reply_dm_', '');
      const modal = new ModalBuilder()
        .setCustomId(`modal_reply_${recipientId}`)
        .setTitle('💬 Kullanıcıya Yanıt Gönder');

      const replyInput = new TextInputBuilder()
        .setCustomId('reply_text')
        .setLabel('İletilecek Yanıtın')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Rıfkı Abi üzerinden iletilecek mesajını yaz...')
        .setMaxLength(1500)
        .setRequired(true);

      modal.addComponents(new ActionRowBuilder().addComponents(replyInput));
      return interaction.showModal(modal);
    }

    // 2. Engelle / Engeli Kaldır Butonları
    if (interaction.isButton() && (interaction.customId.startsWith('block_dm_') || interaction.customId.startsWith('unblock_dm_'))) {
      const isBlocking = interaction.customId.startsWith('block_dm_');
      const userId = interaction.customId.replace(/^(block|unblock)_dm_/, '');

      if (isBlocking) {
        await blockUser(userId);
      } else {
        await unblockUser(userId);
      }

      const updatedRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`reply_dm_${userId}`)
          .setLabel('💬 Yanıtla')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId(isBlocking ? `unblock_dm_${userId}` : `block_dm_${userId}`)
          .setLabel(isBlocking ? '🔓 Engeli Kaldır' : '🚫 Engelle')
          .setStyle(isBlocking ? ButtonStyle.Success : ButtonStyle.Danger)
      );

      await interaction.update({ components: [updatedRow] });
      return interaction.followUp({
        content: isBlocking
          ? `🚫 <@${userId}> (\`${userId}\`) engellendi. Artık Rıfkı Abi üzerinden sana mesaj iletemez.`
          : `🔓 <@${userId}> (\`${userId}\`) engeli kaldırıldı.`,
        ephemeral: true
      }).catch(() => null);
    }

    // 3. Yanıt Modalı Gönderimi
    if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_reply_')) {
      const recipientId = interaction.customId.replace('modal_reply_', '');
      const replyText = interaction.fields.getTextInputValue('reply_text').trim();

      const recipient = await client.users.fetch(recipientId).catch(() => null);
      if (!recipient) {
        return interaction.reply({ content: '❌ Kullanıcı bulunamadı.', ephemeral: true });
      }

      const replyEmbed = new EmbedBuilder()
        .setColor(0x5865F2)
        .setTitle('📩 ygiido\'dan Yanıt Geldi')
        .setDescription(`>>> ${replyText}`)
        .setFooter({ text: 'Rıfkı Abi • Özel Sekreterlik Sistemi' })
        .setTimestamp();

      try {
        await recipient.send({ embeds: [replyEmbed] });
        return interaction.reply({
          content: `✅ Yanıtın <@${recipientId}> (\`${recipient.username}\`) kullanıcısına DM olarak iletildi:\n> ${replyText}`
        });
      } catch {
        return interaction.reply({
          content: `❌ <@${recipientId}> kullanıcısının DM'leri kapalı olduğu için yanıt iletilemedi.`
        });
      }
    }
  } catch (err) {
    console.error('❌ [InteractionCreate Hatası]:', err);
  }
});

process.on('unhandledRejection', reason => {
  console.error('⚠️ [unhandledRejection]:', reason);
});

process.on('uncaughtException', err => {
  console.error('💥 [uncaughtException]:', err);
});

async function shutdown(signal) {
  console.log(`🛑 [${signal}] Bot kapatılıyor...`);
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
