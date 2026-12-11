const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('bakiye')
    .setDescription('Cüzdanınızdaki ve bankanızdaki paranızı gösterir.')
    .addUserOption(opt =>
      opt.setName('kullanici')
        .setDescription('Bakiyesini görüntülemek istediğiniz kullanıcı (İsteğe bağlı)')
    ),

  async execute(interaction) {
    const targetUser = interaction.options.getUser('kullanici') || interaction.user;
    const userData = await userModel.getUser(targetUser.id);
    const total = userData.wallet + userData.bank;

    const embed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setAuthor({ name: `${targetUser.username} Bakiyesi`, iconURL: targetUser.displayAvatarURL({ dynamic: true }) })
      .addFields(
        { name: '👛 Cüzdan', value: `\`${formatNumber(userData.wallet)}\` ${COIN}`, inline: true },
        { name: '🏦 Banka', value: `\`${formatNumber(userData.bank)}\` ${COIN}`, inline: true },
        { name: '💎 Toplam Net Değer', value: `\`${formatNumber(total)}\` ${COIN}`, inline: true }
      )
      .setFooter({ text: 'Beluga Ekonomi • Şans oyunları ve /çalış ile bakiyeni artırabilirsin!' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
