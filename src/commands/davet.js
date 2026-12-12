const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require('discord.js');
const { COLORS } = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('davet')
    .setDescription('Rıfkı Abi ModMail davet linkini ve canlı bot istatistiklerini gösterir.'),

  async execute(interaction, client) {
    const inviteUrl = `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=268561488&scope=bot%20applications.commands`;
    const uptimeMin = Math.floor(process.uptime() / 60);
    const hours = Math.floor(uptimeMin / 60);
    const mins = uptimeMin % 60;

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setAuthor({ name: client.user.username, iconURL: client.user.displayAvatarURL() })
      .setTitle('📬 Rıfkı Abi — %100 Ücretsiz Public ModMail')
      .setDescription(
        'Kendi Discord sunucunuza **Rıfkı Abi ModMail**\'i saniyeler içinde ücretsiz ekleyebilirsiniz!\n' +
        'HTML transkript, 3 departman, 3 hazır şablon, 5 yıldızlı memnuniyet anketi ve yetkili performans raporu dahil.'
      )
      .addFields(
        { name: '🌐 Aktif Sunucu', value: `\`${client.guilds.cache.size}\``, inline: true },
        { name: '⚡ API Gecikmesi', value: `\`${client.ws.ping}ms\``, inline: true },
        { name: '⏱️ Çalışma Süresi', value: `\`${hours}s ${mins}dk\``, inline: true }
      )
      .setFooter({ text: 'Rıfkı Abi ModMail • made by ygiido' })
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setLabel('➕ Sunucuna Ekle')
        .setStyle(ButtonStyle.Link)
        .setURL(inviteUrl)
    );

    await interaction.reply({ embeds: [embed], components: [row], flags: MessageFlags.Ephemeral });
  }
};
