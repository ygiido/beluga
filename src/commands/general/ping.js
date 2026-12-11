const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { COLORS } = require('../../utils/embedHelper');
const { isDatabaseConnected } = require('../../database/db');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Botun gecikme süresini (ping) ve sistem durumunu gösterir.'),

  async execute(interaction, client) {
    const sent = await interaction.reply({
      content: '🏓 Ölçülüyor...',
      fetchReply: true,
      ephemeral: true
    });

    const roundtrip = sent.createdTimestamp - interaction.createdTimestamp;
    const wsPing = client.ws.ping;
    const dbStatus = isDatabaseConnected() ? '🟢 Bağlı' : '🔴 Bağlı Değil';

    const embed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle('🏓 Pong! Beluga Sistem Durumu')
      .addFields(
        { name: '⚡ Mesaj Gecikmesi', value: `\`${roundtrip}ms\``, inline: true },
        { name: '🌐 Discord API Ping', value: `\`${wsPing}ms\``, inline: true },
        { name: '🛡️ Bellek Kullanımı', value: `\`${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)} MB\``, inline: true },
        { name: '🍃 MongoDB Durumu', value: dbStatus, inline: true }
      )
      .setFooter({ text: 'Beluga Eğlence Botu aktif ve sorunsuz çalışıyor!' })
      .setTimestamp();

    await interaction.editReply({ content: null, embeds: [embed] });
  }
};
