const {
  Events,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder
} = require('discord.js');
const { GuildConfig, Ticket } = require('../database/models');
const { COLORS } = require('../config');
const { isGuildPremium } = require('../utils/premium');
const { openTicket, relayUserMessage } = require('../utils/ticketManager');

module.exports = {
  name: Events.MessageCreate,
  async execute(message, client) {
    try {
      if (message.partial) {
        message = await message.fetch().catch(() => message);
      }
      if (!message.author || message.author.bot) return;

      // 1. SUNUCU İÇİ MESAJ: Açık bir ModMail kanalındaysa "İç Not" olarak transkripte kaydet
      if (message.guild) {
        const ticket = await Ticket.findOne({ channelId: message.channel.id, status: 'open' }).lean();
        if (!ticket) return;

        const attachments = [...(message.attachments?.values() || [])].map(a => a.url);
        await Ticket.updateOne(
          { _id: ticket._id },
          {
            $push: {
              messages: {
                authorId: message.author.id,
                authorTag: message.author.username,
                direction: 'internal',
                content: message.content || '',
                attachments,
                timestamp: new Date()
              }
            }
          }
        );
        return;
      }

      // 2. DM MESAJI: Kullanıcının açık bir bileti var mı kontrol et
      const existingTicket = await Ticket.findOne({ userId: message.author.id, status: 'open' }).lean();
      if (existingTicket) {
        const cfg = await GuildConfig.findOne({ guildId: existingTicket.guildId }).lean();
        if (cfg?.blockedUsers?.includes(message.author.id)) {
          return message.reply('🚫 Bu sunucunun ModMail sisteminden engellendiniz.').catch(() => null);
        }
        const relayed = await relayUserMessage({
          client,
          ticket: existingTicket,
          message,
          guildConfig: cfg
        });
        if (relayed) return;
      }

      // Kullanıcının botla ortak ve ModMail kurulu olduğu sunucuları bul
      const configuredGuilds = await GuildConfig.find({ enabled: true, categoryId: { $ne: null } }).lean();
      const mutualGuilds = [];

      for (const cfg of configuredGuilds) {
        const guild = client.guilds.cache.get(cfg.guildId);
        if (!guild) continue;
        const member = await guild.members.fetch(message.author.id).catch(() => null);
        if (member) {
          mutualGuilds.push({ guild, cfg });
        }
      }

      if (mutualGuilds.length === 0) {
        return message.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(COLORS.WARNING)
              .setTitle('📬 ModMail Kurulu Sunucu Bulunamadı')
              .setDescription(
                'Ortak olduğumuz hiçbir sunucuda henüz **Rıfkı Abi ModMail** kurulu değil.\n' +
                'Sunucu yöneticisi `/kurulum` komutuyla ModMail\'i aktif edebilir.'
              )
          ]
        }).catch(() => null);
      }

      // Kullanıcının ilk mesajını geçici belleğe al (5 dk TTL)
      client.pendingDmMessages.set(message.author.id, {
        message,
        expiresAt: Date.now() + 5 * 60 * 1000
      });

      // Birden fazla sunucu varsa sunucu seçtir
      if (mutualGuilds.length > 1) {
        const select = new StringSelectMenuBuilder()
          .setCustomId(`mm_select_guild_${message.author.id}`)
          .setPlaceholder('İletişime geçmek istediğiniz sunucuyu seçin...')
          .addOptions(
            mutualGuilds.slice(0, 25).map(({ guild }) => ({
              label: guild.name.slice(0, 100),
              value: guild.id,
              description: `${guild.memberCount} üye`,
              emoji: '🏠'
            }))
          );

        return message.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(COLORS.PRIMARY)
              .setTitle('🏠 Sunucu Seçin')
              .setDescription('Birden fazla sunucuda ortağız. Hangi sunucunun yetkililerine ulaşmak istiyorsunuz?')
          ],
          components: [new ActionRowBuilder().addComponents(select)]
        });
      }

      // Tek sunucu varsa: engelli mi kontrol et, departmanları varsa seçtir
      const { guild, cfg } = mutualGuilds[0];
      if (cfg.blockedUsers?.includes(message.author.id)) {
        client.pendingDmMessages.delete(message.author.id);
        return message.reply(`🚫 **${guild.name}** sunucusunun ModMail sisteminden engellendiniz.`).catch(() => null);
      }

      const activeDepts = isGuildPremium(cfg) ? (cfg.departments || []) : (cfg.departments || []).slice(0, 1);

      if (activeDepts.length > 1) {
        const deptSelect = new StringSelectMenuBuilder()
          .setCustomId(`mm_select_dept_${guild.id}_${message.author.id}`)
          .setPlaceholder('Destek departmanı seçin...')
          .addOptions(
            activeDepts.slice(0, 25).map(d => ({
              label: d.name.slice(0, 100),
              value: d.id,
              description: (d.description || 'Destek talebi').slice(0, 100),
              emoji: d.emoji || '📩'
            }))
          );

        return message.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(COLORS.PRIMARY)
              .setAuthor({ name: guild.name, iconURL: guild.iconURL() || undefined })
              .setTitle('📂 Departman Seçin')
              .setDescription('Talebinizi en hızlı çözebilmemiz için lütfen ilgili departmanı seçin:')
          ],
          components: [new ActionRowBuilder().addComponents(deptSelect)]
        });
      }

      // Tek departman veya varsayılan -> hemen bilet aç
      client.pendingDmMessages.delete(message.author.id);
      await openTicket({
        client,
        guild,
        guildConfig: cfg,
        user: message.author,
        department: activeDepts[0] || null,
        initialMessage: message
      });
    } catch (err) {
      console.error('❌ [MessageCreate Hatası]:', err);
    }
  }
};
