const {
  Events,
  MessageFlags,
  EmbedBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  StringSelectMenuBuilder
} = require('discord.js');
const { GuildConfig, Ticket } = require('../database/models');
const { COLORS } = require('../config');
const { isGuildPremium } = require('../utils/premium');
const {
  buildControlPanel,
  openTicket,
  relayStaffReply,
  closeTicket
} = require('../utils/ticketManager');

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction, client) {
    try {
      // 1. SLASH KOMUTLARI
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        if (!command) return;

        try {
          await command.execute(interaction, client);
        } catch (err) {
          console.error(`❌ [Komut Hatası] /${interaction.commandName}:`, err);
          const payload = {
            content: '❌ Komut çalıştırılırken beklenmeyen bir hata oluştu.',
            flags: MessageFlags.Ephemeral
          };
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp(payload).catch(() => null);
          } else {
            await interaction.reply(payload).catch(() => null);
          }
        }
        return;
      }

      // 2. DM SUNUCU SEÇİM MENÜSÜ
      if (interaction.isStringSelectMenu() && interaction.customId.startsWith('mm_select_guild_')) {
        const guildId = interaction.values[0];
        const guild = client.guilds.cache.get(guildId);
        const cfg = await GuildConfig.findOne({ guildId }).lean();
        if (!guild || !cfg) {
          return interaction.update({ content: '❌ Sunucu yapılandırması bulunamadı.', embeds: [], components: [] });
        }

        if (cfg.blockedUsers?.includes(interaction.user.id)) {
          client.pendingDmMessages.delete(interaction.user.id);
          return interaction.update({
            content: `🚫 **${guild.name}** sunucusunun ModMail sisteminden engellendiniz.`,
            embeds: [],
            components: []
          });
        }

        const activeDepts = isGuildPremium(cfg) ? (cfg.departments || []) : (cfg.departments || []).slice(0, 1);
        if (activeDepts.length > 1) {
          const deptSelect = new StringSelectMenuBuilder()
            .setCustomId(`mm_select_dept_${guild.id}_${interaction.user.id}`)
            .setPlaceholder('Destek departmanı seçin...')
            .addOptions(
              activeDepts.slice(0, 25).map(d => ({
                label: d.name.slice(0, 100),
                value: d.id,
                description: (d.description || 'Destek talebi').slice(0, 100),
                emoji: d.emoji || '📩'
              }))
            );

          return interaction.update({
            embeds: [
              new EmbedBuilder()
                .setColor(COLORS.PRIMARY)
                .setAuthor({ name: guild.name, iconURL: guild.iconURL() || undefined })
                .setTitle('📂 Departman Seçin')
                .setDescription('Lütfen talebinizle ilgili departmanı seçin:')
            ],
            components: [new ActionRowBuilder().addComponents(deptSelect)]
          });
        }

        const pending = client.pendingDmMessages.get(interaction.user.id);
        client.pendingDmMessages.delete(interaction.user.id);

        await interaction.update({ content: `✅ **${guild.name}** için biletiniz açılıyor...`, embeds: [], components: [] });
        await openTicket({
          client,
          guild,
          guildConfig: cfg,
          user: interaction.user,
          department: activeDepts[0] || null,
          initialMessage: pending?.message || null
        });
        return;
      }

      // 3. DM DEPARTMAN SEÇİM MENÜSÜ
      if (interaction.isStringSelectMenu() && interaction.customId.startsWith('mm_select_dept_')) {
        const parts = interaction.customId.split('_');
        const guildId = parts[3];
        const deptId = interaction.values[0];
        const guild = client.guilds.cache.get(guildId);
        const cfg = await GuildConfig.findOne({ guildId }).lean();
        if (!guild || !cfg) {
          return interaction.update({ content: '❌ Sunucu bulunamadı.', embeds: [], components: [] });
        }

        const dept = (cfg.departments || []).find(d => d.id === deptId) || null;
        const pending = client.pendingDmMessages.get(interaction.user.id);
        client.pendingDmMessages.delete(interaction.user.id);

        await interaction.update({
          content: `✅ **${guild.name}** — **${dept?.name || 'Genel Destek'}** biletiniz açılıyor...`,
          embeds: [],
          components: []
        });

        await openTicket({
          client,
          guild,
          guildConfig: cfg,
          user: interaction.user,
          department: dept,
          initialMessage: pending?.message || null
        });
        return;
      }

      // 4. CSAT 5 YILDIZLI MEMNUNİYET ANKETİ BUTONLARI (DM)
      if (interaction.isButton() && interaction.customId.startsWith('csat_')) {
        const [, ticketId, starStr] = interaction.customId.split('_');
        const rating = Number(starStr);
        const ticket = await Ticket.findOneAndUpdate(
          { _id: ticketId, userId: interaction.user.id, rating: null },
          { $set: { rating } },
          { returnDocument: 'after' }
        ).lean();

        if (!ticket) {
          return interaction.reply({
            content: 'Bu bileti zaten değerlendirdiniz.',
            flags: MessageFlags.Ephemeral
          });
        }

        await interaction.update({
          components: []
        });

        await interaction.followUp({
          content: `✅ Geri bildiriminiz için teşekkürler! (**${'⭐'.repeat(rating)}** — ${rating}/5)`,
          flags: MessageFlags.Ephemeral
        });

        // Log kanalına puan bilgisini düş
        const cfg = await GuildConfig.findOne({ guildId: ticket.guildId }).lean();
        if (cfg?.logChannelId) {
          const logCh = await client.channels.fetch(cfg.logChannelId).catch(() => null);
          if (logCh) {
            await logCh.send(
              `⭐ **Memnuniyet Puanı:** Bilet **#${ticket.ticketNumber}** için <@${ticket.userId}> **${rating}/5** verdi!` +
              (ticket.claimedBy ? ` *(Yetkili: <@${ticket.claimedBy}>)*` : '')
            ).catch(() => null);
          }
        }
        return;
      }

      // 5. BİLET KONTROL PANELİ BUTONLARI
      if (interaction.isButton() && interaction.customId.startsWith('tm_')) {
        const [, action, ticketId] = interaction.customId.split('_');
        const ticket = await Ticket.findOne({ _id: ticketId, status: 'open' }).lean();
        if (!ticket) {
          return interaction.reply({ content: '❌ Bu bilet zaten kapatılmış.', flags: MessageFlags.Ephemeral });
        }

        if (action === 'reply' || action === 'anon') {
          const isAnon = action === 'anon';
          const modal = new ModalBuilder()
            .setCustomId(`modal_tm_${action}_${ticketId}`)
            .setTitle(isAnon ? '🕵️ Anonim Yanıt Gönder' : '💬 Üyeye Yanıt Gönder');

          const input = new TextInputBuilder()
            .setCustomId('reply_content')
            .setLabel('Mesajınız')
            .setStyle(TextInputStyle.Paragraph)
            .setPlaceholder('Üyeye DM olarak iletilecek yanıtı yazın...')
            .setMaxLength(1800)
            .setRequired(true);

          modal.addComponents(new ActionRowBuilder().addComponents(input));
          return interaction.showModal(modal);
        }

        if (action === 'claim') {
          await Ticket.updateOne({ _id: ticketId }, { $set: { claimedBy: interaction.user.id } });
          await interaction.update({ components: [buildControlPanel(ticketId, interaction.user.id)] });
          return interaction.followUp({ content: `✋ Bilet <@${interaction.user.id}> tarafından sahiplenildi.` });
        }

        if (action === 'close') {
          const modal = new ModalBuilder()
            .setCustomId(`modal_tm_close_${ticketId}`)
            .setTitle('🔒 Bileti Kapat');

          const reasonInput = new TextInputBuilder()
            .setCustomId('close_reason')
            .setLabel('Kapatma Sebebi')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Örn: Sorun çözüldü')
            .setValue('Sorun çözüldü')
            .setMaxLength(200)
            .setRequired(false);

          modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
          return interaction.showModal(modal);
        }

        if (action === 'block') {
          await GuildConfig.updateOne(
            { guildId: ticket.guildId },
            { $addToSet: { blockedUsers: ticket.userId } }
          );
          const cfg = await GuildConfig.findOne({ guildId: ticket.guildId }).lean();
          await interaction.reply({
            content: `🚫 <@${ticket.userId}> sunucu ModMail sisteminden engellendi ve bilet kapatılıyor.`
          });
          await closeTicket({
            client,
            ticket,
            guildConfig: cfg,
            closedByUser: interaction.user,
            reason: 'Kullanıcı engellendi'
          });
          return;
        }
      }

      // 6. BİLET MODALLARI (Yanıtla / Anonim Yanıtla / Kapat)
      if (interaction.isModalSubmit() && interaction.customId.startsWith('modal_tm_')) {
        const parts = interaction.customId.split('_');
        const action = parts[2];
        const ticketId = parts[3];

        const ticket = await Ticket.findOne({ _id: ticketId, status: 'open' }).lean();
        if (!ticket) {
          return interaction.reply({ content: '❌ Bu bilet artık açık değil.', flags: MessageFlags.Ephemeral });
        }
        const cfg = await GuildConfig.findOne({ guildId: ticket.guildId }).lean();

        if (action === 'reply' || action === 'anon') {
          const content = interaction.fields.getTextInputValue('reply_content').trim();
          const res = await relayStaffReply({
            client,
            ticket,
            staffUser: interaction.user,
            content,
            anonymous: action === 'anon',
            guildConfig: cfg
          });
          if (!res.ok) {
            return interaction.reply({ content: `❌ ${res.error}`, flags: MessageFlags.Ephemeral });
          }
          return interaction.reply({ content: '✅ Yanıtınız üyeye iletildi.', flags: MessageFlags.Ephemeral });
        }

        if (action === 'close') {
          const reason = interaction.fields.getTextInputValue('close_reason')?.trim() || 'Çözüldü';
          await interaction.reply({ content: '🔒 Bilet kapatılıyor ve HTML transkript oluşturuluyor...', flags: MessageFlags.Ephemeral });
          await closeTicket({
            client,
            ticket,
            guildConfig: cfg,
            closedByUser: interaction.user,
            reason
          });
        }
      }
    } catch (err) {
      console.error('❌ [InteractionCreate Hatası]:', err);
    }
  }
};
