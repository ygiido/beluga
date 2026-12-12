const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const { GuildConfig } = require('../database/models');
const { COLORS } = require('../config');
const { isGuildPremium } = require('../utils/premium');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ayarlar')
    .setDescription('💎 Premium ModMail ayarlarını (renk, karşılama, otomatik kapatma, SLA, CSAT) yapılandırır.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption(opt =>
      opt.setName('renk')
        .setDescription('💎 Özel embed HEX rengi (Örn: #FF5500)')
    )
    .addStringOption(opt =>
      opt.setName('karsilama-mesaji')
        .setDescription('💎 Bilet açıldığında üyeye giden özel karşılama mesajı')
    )
    .addStringOption(opt =>
      opt.setName('kapanis-mesaji')
        .setDescription('💎 Bilet kapandığında üyeye giden özel kapanış mesajı')
    )
    .addIntegerOption(opt =>
      opt.setName('oto-kapatma-saat')
        .setDescription('💎 Hareketsiz biletlerin otomatik kapanma süresi (saat, 0 = kapalı)')
        .setMinValue(0)
        .setMaxValue(168)
    )
    .addIntegerOption(opt =>
      opt.setName('sla-dakika')
        .setDescription('💎 Sahipsiz/yanıtsız bilet alarm süresi (dakika, 0 = kapalı)')
        .setMinValue(0)
        .setMaxValue(1440)
    )
    .addBooleanOption(opt =>
      opt.setName('memnuniyet-anketi')
        .setDescription('💎 Bilet kapanışında 5 yıldızlı memnuniyet anketi (CSAT) gönderilsin mi?')
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: '❌ Bu komut sadece sunucularda kullanılabilir.', flags: MessageFlags.Ephemeral });
    }

    const cfg = await GuildConfig.findOne({ guildId: interaction.guild.id }).lean();
    if (!cfg) {
      return interaction.reply({ content: '❌ Önce `/kurulum` komutuyla ModMail sistemini kurmalısınız.', flags: MessageFlags.Ephemeral });
    }

    if (!isGuildPremium(cfg)) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.GOLD)
            .setTitle('💎 Premium Özellik')
            .setDescription(
              'Özel marka rengi, karşılama/kapanış mesajları, otomatik kapatma, SLA alarmları ve 5 yıldızlı CSAT anketi **Rıfkı Abi Premium** özelliğidir.\n\n' +
              'Detaylar ve aktivasyon için **`/premium`** komutunu kullanın.'
            )
        ],
        flags: MessageFlags.Ephemeral
      });
    }

    const updates = {};
    const color = interaction.options.getString('renk');
    const welcome = interaction.options.getString('karsilama-mesaji');
    const closeMsg = interaction.options.getString('kapanis-mesaji');
    const autoClose = interaction.options.getInteger('oto-kapatma-saat');
    const sla = interaction.options.getInteger('sla-dakika');
    const csat = interaction.options.getBoolean('memnuniyet-anketi');

    if (color !== null) {
      if (!/^#?[0-9A-Fa-f]{6}$/.test(color)) {
        return interaction.reply({ content: '❌ Geçersiz HEX renk kodu! Örnek: `#5865F2`', flags: MessageFlags.Ephemeral });
      }
      updates.embedColor = color.startsWith('#') ? color : `#${color}`;
    }
    if (welcome !== null) updates.welcomeMessage = welcome;
    if (closeMsg !== null) updates.closeMessage = closeMsg;
    if (autoClose !== null) updates.autoCloseHours = autoClose;
    if (sla !== null) updates.slaMinutes = sla;
    if (csat !== null) updates.csatEnabled = csat;

    const updated = Object.keys(updates).length > 0
      ? await GuildConfig.findOneAndUpdate(
          { guildId: interaction.guild.id },
          { $set: updates },
          { returnDocument: 'after' }
        ).lean()
      : cfg;

    const embed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle('💎 Premium ModMail Ayarları')
      .addFields(
        { name: '🎨 Embed Rengi', value: `\`${updated.embedColor}\``, inline: true },
        { name: '⏱️ Otomatik Kapatma', value: updated.autoCloseHours > 0 ? `\`${updated.autoCloseHours} saat\`` : 'Kapalı', inline: true },
        { name: '🚨 SLA Alarmı', value: updated.slaMinutes > 0 ? `\`${updated.slaMinutes} dk\`` : 'Kapalı', inline: true },
        { name: '⭐ Memnuniyet Anketi (CSAT)', value: updated.csatEnabled ? '🟢 Açık' : '🔴 Kapalı', inline: true },
        { name: '👋 Karşılama Mesajı', value: updated.welcomeMessage.slice(0, 300), inline: false },
        { name: '🔒 Kapanış Mesajı', value: updated.closeMessage.slice(0, 300), inline: false }
      )
      .setTimestamp();

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
};
