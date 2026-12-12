const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { COLORS } = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('yardim')
    .setDescription('Rıfkı Abi ModMail botunun tüm komutlarını ve kullanım rehberini gösterir.'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle('📬 Rıfkı Abi • Profesyonel ModMail Rehberi')
      .setDescription(
        'Üyeleriniz **Rıfkı Abi**\'ye DM attığında sunucunuzda otomatik özel bilet kanalı açılır. ' +
        'Bilet kanalında normal yazılan mesajlar **İç Not** olarak gizli kalır; üyeye yalnızca `/yanit`, `/s` veya butonlarla cevap gider.'
      )
      .addFields(
        {
          name: '⚙️ Kurulum & Yönetim (Ücretsiz)',
          value: [
            '`/kurulum` — ModMail kategorisi, yetkili rolü ve log kanalını kurar',
            '`/departman` — Destek departmanlarını yönetir (Free: 1 / 💎 Premium: 20)',
            '`/sablon` — Hazır cevap şablonları (Free: 3 / 💎 Premium: 100)',
            '`/engel` — ModMail engelli kullanıcı yönetimi'
          ].join('\n'),
          inline: false
        },
        {
          name: '💬 Bilet İçi Komutlar',
          value: [
            '`/yanit [mesaj] [anonim]` — Üyeye normal veya anonim yanıt gönderir',
            '`/s [isim] [anonim]` — Kayıtlı hazır şablonu 1 saniyede gönderir',
            '`/kapat [sebep]` — Bileti kapatır ve HTML transkripti log kanalına atar'
          ].join('\n'),
          inline: false
        },
        {
          name: '💎 Premium Özellikler',
          value: [
            '`/ayarlar` — Özel renk, karşılama/kapanış mesajı, oto-kapatma, SLA, CSAT',
            '`/rapor` — Yetkili performans karnesi, yanıt hızı ve ⭐ memnuniyet puanları',
            '`/premium durum` / `/premium aktif [kod]` — Plan bilgisi ve aktivasyon'
          ].join('\n'),
          inline: false
        }
      )
      .setFooter({ text: 'Rıfkı Abi ModMail • made by ygiido' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
};
