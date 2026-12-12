const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const { GuildConfig, LicenseKey } = require('../database/models');
const { COLORS } = require('../config');
const { isGuildPremium } = require('../utils/premium');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('premium')
    .setDescription('Sunucunuzun Premium durumunu görüntüler veya lisans koduyla Premium aktif eder.')
    .addSubcommand(sub =>
      sub.setName('durum')
        .setDescription('Ücretsiz ve Premium özellikleri ile sunucunuzun plan durumunu gösterir.')
    )
    .addSubcommand(sub =>
      sub.setName('aktif')
        .setDescription('Satın aldığınız lisans anahtarıyla bu sunucuda Premium aktif eder.')
        .addStringOption(opt =>
          opt.setName('kod')
            .setDescription('Lisans anahtarı (Örn: RFK-XXXX-XXXX-XXXX)')
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: '❌ Bu komut sadece sunucularda kullanılabilir.', flags: MessageFlags.Ephemeral });
    }

    const sub = interaction.options.getSubcommand();
    const cfg = await GuildConfig.findOne({ guildId: interaction.guild.id }).lean();

    if (sub === 'durum') {
      const premium = isGuildPremium(cfg);
      const untilTs = cfg?.premiumUntil ? Math.floor(new Date(cfg.premiumUntil).getTime() / 1000) : null;

      const embed = new EmbedBuilder()
        .setColor(premium ? COLORS.GOLD : COLORS.PRIMARY)
        .setTitle('💎 Rıfkı Abi ModMail • Plan & Özellikler')
        .setDescription(
          premium
            ? `✅ Bu sunucuda **💎 PREMIUM** aktif!\n📅 **Bitiş Tarihi:** <t:${untilTs}:F> (<t:${untilTs}:R>)`
            : '🆓 Bu sunucu şu an **Ücretsiz Plan** kullanıyor.\nLisans kodunuz varsa **`/premium aktif [kod]`** ile anında yükseltebilirsiniz!'
        )
        .addFields(
          {
            name: '🆓 Ücretsiz Plan',
            value: [
              '• Çift yönlü DM ↔ Sunucu bilet köprüsü',
              '• İç Notlar (Staff-only) & Anonim yanıt',
              '• Sahiplenme, Engelleme, Kullanıcı özeti',
              '• Otomatik karanlık tema HTML Transkript',
              '• **1** Departman • **3** Hazır Şablon'
            ].join('\n'),
            inline: false
          },
          {
            name: '💎 Premium Plan',
            value: [
              '• **20** Departman (her biri ayrı kategori + yetkili rolü)',
              '• **100** Hazır Cevap Şablonu (`/s`)',
              '• ⭐ **5 Yıldızlı Memnuniyet Anketi (CSAT)**',
              '• 📊 **Yetkili Performans Raporu (`/rapor`)**',
              '• ⏱️ **Otomatik Kapatma** & **🚨 SLA Alarmı**',
              '• 🎨 **Özel Marka** (Embed rengi, karşılama/kapanış mesajı)'
            ].join('\n'),
            inline: false
          }
        )
        .setTimestamp();

      return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    if (sub === 'aktif') {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({
          content: '❌ Premium aktif edebilmek için **Sunucuyu Yönet** yetkisine sahip olmalısınız.',
          flags: MessageFlags.Ephemeral
        });
      }

      const code = interaction.options.getString('kod').trim().toUpperCase();
      const key = await LicenseKey.findOne({ code }).lean();

      if (!key) {
        return interaction.reply({ content: '❌ Geçersiz lisans anahtarı.', flags: MessageFlags.Ephemeral });
      }
      if (key.redeemedByGuild) {
        return interaction.reply({ content: '❌ Bu lisans anahtarı daha önce kullanılmış.', flags: MessageFlags.Ephemeral });
      }

      // Mevcut premium varsa üzerine ekle, yoksa şimdiden başlat
      const baseMs = isGuildPremium(cfg) ? new Date(cfg.premiumUntil).getTime() : Date.now();
      const newUntil = new Date(baseMs + key.durationDays * 24 * 60 * 60 * 1000);

      await GuildConfig.findOneAndUpdate(
        { guildId: interaction.guild.id },
        { $set: { guildId: interaction.guild.id, premiumUntil: newUntil } },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );

      await LicenseKey.updateOne(
        { _id: key._id },
        {
          $set: {
            redeemedByGuild: interaction.guild.id,
            redeemedByUser: interaction.user.id,
            redeemedAt: new Date()
          }
        }
      );

      const untilTs = Math.floor(newUntil.getTime() / 1000);
      const embed = new EmbedBuilder()
        .setColor(COLORS.GOLD)
        .setTitle('🎉 Rıfkı Abi Premium Aktif Edildi!')
        .setDescription(
          `**${interaction.guild.name}** sunucusuna **${key.durationDays} günlük Premium** tanımlandı!\n` +
          `📅 **Bitiş:** <t:${untilTs}:F> (<t:${untilTs}:R>)\n\n` +
          'Artık `/ayarlar`, `/rapor`, 20 departman ve 100 hazır şablonun tamamı açık!'
        )
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }
  }
};
