const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('siralama')
    .setDescription('En zengin veya en yüksek seviyeli kullanıcıları listeler.')
    .addStringOption(opt =>
      opt.setName('kategori')
        .setDescription('Sıralama türünü seçin')
        .addChoices(
          { name: '💰 En Zenginler (Toplam Para)', value: 'wealth' },
          { name: '⭐ En Yüksek Seviyeler (Level/XP)', value: 'level' },
          { name: '🎖️ En Çok İtibar (Rep)', value: 'rep' }
        )
    ),

  async execute(interaction) {
    const type = interaction.options.getString('kategori') || 'wealth';
    const leaders = await userModel.getLeaderboard(10, type);

    if (leaders.length === 0) {
      return interaction.reply({ content: 'Henüz sıralamada kimse bulunmuyor!', ephemeral: true });
    }

    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

    let title = '🏆 En Zenginler Liderlik Tablosu';
    if (type === 'level') title = '⭐ En Yüksek Seviyeler Tablosu';
    if (type === 'rep') title = '🎖️ En Çok İtibar (Rep) Tablosu';

    const lines = leaders.map((row, index) => {
      const medal = medals[index] || `\`#${index + 1}\``;
      if (type === 'wealth') {
        return `${medal} <@${row.id}> — **${formatNumber(row.total)}** ${COIN}`;
      } else if (type === 'level') {
        return `${medal} <@${row.id}> — **Level ${row.level}** (\`${row.xp} XP\`)`;
      } else {
        return `${medal} <@${row.id}> — **${row.rep} Rep**`;
      }
    });

    const embed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle(title)
      .setDescription(lines.join('\n\n'))
      .setFooter({ text: 'Zirveye çıkmak için oyunlar oyna ve çalış!' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
