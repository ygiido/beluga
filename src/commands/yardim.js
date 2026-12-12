const { SlashCommandBuilder, EmbedBuilder, MessageFlags } = require('discord.js');
const { COLORS, LIMITS } = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('yardim')
    .setDescription('Rıfkı Abi ModMail botunun tüm komutlarını ve kullanım rehberini gösterir.'),

  async execute(interaction) {
    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle('📬 Rıfkı Abi • Ücretsiz Public ModMail Rehberi')
      .setDescription(
        'Üyeleriniz **Rıfkı Abi**\'ye DM attığında sunucunuzda otomatik özel bilet kanalı açılır. ' +
        'Bilet kanalında normal yazılan mesajlar **İç Not** olarak gizli kalır; üyeye yalnızca `/yanit`, `/s` veya butonlarla cevap gider.'
      )
      .addFields(
        {
          name: '⚙️ Kurulum & Yönetim',
          value: [
            '`/kurulum` — ModMail kategorisi, yetkili rolü ve log kanalını tek komutla kurar',
            `\`/departman\` — Destek departmanlarını yönetir (En fazla **${LIMITS.MAX_DEPARTMENTS}** departman)`,
            `\`/sablon\` — Hazır cevap şablonlarını yönetir (En fazla **${LIMITS.MAX_SNIPPETS}** şablon)`,
            '`/ayarlar` — Özel renk, karşılama/kapanış mesajı, oto-kapatma, SLA ve ⭐ CSAT anketi',
            '`/rapor` — Yetkili performans karnesi, ortalama yanıt süresi ve memnuniyet puanları',
            '`/engel` — ModMail engelli kullanıcı yönetimi'
          ].join('\n'),
          inline: false
        },
        {
          name: '💬 Bilet İçi Komutlar',
          value: [
            '`/yanit [mesaj] [anonim]` — Üyeye normal veya anonim yanıt gönderir',
            '`/s [isim] [anonim]` — Kayıtlı hazır şablonu 1 saniyede gönderir',
            '`/kapat [sebep]` — Bileti kapatır ve karanlık tema HTML transkripti log kanalına atar'
          ].join('\n'),
          inline: false
        }
      )
      .setFooter({ text: 'Rıfkı Abi ModMail • %100 Ücretsiz • made by ygiido' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
};
