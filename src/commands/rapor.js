const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const { GuildConfig, Ticket } = require('../database/models');
const { COLORS } = require('../config');
const { isGuildPremium } = require('../utils/premium');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rapor')
    .setDescription('💎 Premium: Yetkili performans karnesi, ortalama yanıt süresi ve memnuniyet puanları.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: '❌ Bu komut sadece sunucularda kullanılabilir.', flags: MessageFlags.Ephemeral });
    }

    const cfg = await GuildConfig.findOne({ guildId: interaction.guild.id }).lean();
    if (!cfg) {
      return interaction.reply({ content: '❌ Önce `/kurulum` yapmalısınız.', flags: MessageFlags.Ephemeral });
    }

    if (!isGuildPremium(cfg)) {
      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.GOLD)
            .setTitle('💎 Premium Özellik: Yetkili Performans Raporu')
            .setDescription(
              'Yetkili başına çözülen bilet sayısı, ortalama ilk yanıt süresi ve 5 yıldızlı memnuniyet ortalaması **Rıfkı Abi Premium** özelliğidir.\n\n' +
              'Aktif etmek için **`/premium`** komutunu inceleyin.'
            )
        ],
        flags: MessageFlags.Ephemeral
      });
    }

    const tickets = await Ticket.find({ guildId: interaction.guild.id }).lean();
    const total = tickets.length;
    const openCount = tickets.filter(t => t.status === 'open').length;
    const closedCount = total - openCount;

    // Ortalama ilk yanıt süresi (dk)
    const responseTimes = tickets
      .filter(t => t.firstStaffReplyAt && t.createdAt)
      .map(t => (new Date(t.firstStaffReplyAt).getTime() - new Date(t.createdAt).getTime()) / 60000);
    const avgRespMin = responseTimes.length > 0
      ? (responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length).toFixed(1)
      : 'Veri yok';

    // Genel memnuniyet puanı
    const rated = tickets.filter(t => typeof t.rating === 'number');
    const avgRating = rated.length > 0
      ? (rated.reduce((a, b) => a + b.rating, 0) / rated.length).toFixed(2)
      : 'Veri yok';

    // Yetkili bazlı istatistik
    const staffMap = new Map();
    for (const t of tickets) {
      const staffId = t.claimedBy || t.closedBy;
      if (!staffId || staffId === interaction.client.user.id) continue;
      if (!staffMap.has(staffId)) {
        staffMap.set(staffId, { count: 0, ratings: [] });
      }
      const stat = staffMap.get(staffId);
      stat.count += 1;
      if (typeof t.rating === 'number') stat.ratings.push(t.rating);
    }

    const staffLines = [...staffMap.entries()]
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10)
      .map(([id, st], idx) => {
        const starAvg = st.ratings.length > 0
          ? ` • ⭐ ${(st.ratings.reduce((a, b) => a + b, 0) / st.ratings.length).toFixed(1)}/5`
          : '';
        return `**${idx + 1}.** <@${id}> — \`${st.count}\` bilet${starAvg}`;
      });

    const embed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle(`📊 ${interaction.guild.name} • ModMail Performans Raporu`)
      .addFields(
        { name: '📬 Toplam Bilet', value: `\`${total}\` (Açık: \`${openCount}\` / Kapalı: \`${closedCount}\`)`, inline: true },
        { name: '⚡ Ort. İlk Yanıt', value: avgRespMin === 'Veri yok' ? avgRespMin : `\`${avgRespMin} dk\``, inline: true },
        { name: '⭐ Memnuniyet (CSAT)', value: avgRating === 'Veri yok' ? avgRating : `\`${avgRating} / 5.0\` (${rated.length} oy)`, inline: true },
        {
          name: '🏆 En Aktif Yetkililer',
          value: staffLines.length > 0 ? staffLines.join('\n') : 'Henüz yetkili istatistiği oluşmadı.',
          inline: false
        }
      )
      .setFooter({ text: '💎 Rıfkı Abi ModMail Premium Analitik' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  }
};
