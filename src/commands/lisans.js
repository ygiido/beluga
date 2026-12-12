const {
  SlashCommandBuilder,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const { GuildConfig, LicenseKey } = require('../database/models');
const { BOT_OWNER_ID, COLORS } = require('../config');
const { generateLicenseCode } = require('../utils/premium');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lisans')
    .setDescription('👑 Sadece Bot Sahibi: Premium lisans anahtarı üretir, listeler veya iptal eder.')
    .addSubcommand(sub =>
      sub.setName('uret')
        .setDescription('Yeni tek kullanımlık Premium lisans anahtar(lar)ı üretir.')
        .addIntegerOption(opt =>
          opt.setName('gun')
            .setDescription('Premium süresi (gün, örn: 30)')
            .setMinValue(1)
            .setMaxValue(3650)
            .setRequired(true)
        )
        .addIntegerOption(opt =>
          opt.setName('adet')
            .setDescription('Üretilecek kod sayısı (varsayılan: 1)')
            .setMinValue(1)
            .setMaxValue(10)
        )
    )
    .addSubcommand(sub =>
      sub.setName('iptal')
        .setDescription('Bir sunucunun Premium üyeliğini anında sonlandırır.')
        .addStringOption(opt =>
          opt.setName('sunucu-id')
            .setDescription('Premium iptal edilecek sunucu ID')
            .setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub.setName('liste')
        .setDescription('Kullanılmamış son 15 lisans anahtarını listeler.')
    ),

  async execute(interaction) {
    if (interaction.user.id !== BOT_OWNER_ID) {
      return interaction.reply({
        content: '🚫 Bu komutu yalnızca **bot sahibi** kullanabilir.',
        flags: MessageFlags.Ephemeral
      });
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'uret') {
      const days = interaction.options.getInteger('gun');
      const count = interaction.options.getInteger('adet') || 1;
      const codes = [];

      for (let i = 0; i < count; i++) {
        const code = generateLicenseCode();
        await LicenseKey.create({
          code,
          durationDays: days,
          createdBy: interaction.user.id
        });
        codes.push(code);
      }

      const embed = new EmbedBuilder()
        .setColor(COLORS.GOLD)
        .setTitle(`🔑 ${count} Adet Premium Lisans Üretildi (${days} Gün)`)
        .setDescription(codes.map(c => `\`${c}\``).join('\n'))
        .setFooter({ text: 'Müşteri sunucusunda: /premium aktif [kod]' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (sub === 'iptal') {
      const guildId = interaction.options.getString('sunucu-id').trim();
      await GuildConfig.updateOne({ guildId }, { $set: { premiumUntil: null } });
      return interaction.reply({
        content: `✅ \`${guildId}\` sunucusunun Premium üyeliği iptal edildi.`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'liste') {
      const unused = await LicenseKey.find({ redeemedByGuild: null })
        .sort({ createdAt: -1 })
        .limit(15)
        .lean();

      const desc = unused.length === 0
        ? 'Kullanılmamış lisans anahtarı yok.'
        : unused.map(k => `• \`${k.code}\` — **${k.durationDays} gün**`).join('\n');

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.GOLD)
            .setTitle(`🔑 Kullanılmamış Lisanslar (${unused.length})`)
            .setDescription(desc)
        ],
        flags: MessageFlags.Ephemeral
      });
    }
  }
};
