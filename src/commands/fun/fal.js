const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getRandomTarot } = require('../../utils/funData');
const { COLORS } = require('../../utils/embedHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('fal')
    .setDescription('Günün Tarot kartını çeker ve gizemli kehanetini öğrenirsin.'),

  async execute(interaction) {
    const tarot = getRandomTarot();

    const embed = new EmbedBuilder()
      .setColor(COLORS.PURPLE)
      .setTitle('🔮 Mistik Tarot Falı')
      .setAuthor({ name: `${interaction.user.username} için kart çekildi`, iconURL: interaction.user.displayAvatarURL({ dynamic: true }) })
      .addFields(
        { name: '🎴 Çekilen Kart', value: `**${tarot.card}**`, inline: false },
        { name: '✨ Kartın Mesajı', value: `>>> ${tarot.meaning}`, inline: false }
      )
      .setFooter({ text: 'Gelecek bilinmezliklerle doludur, kartlar sadece birer fısıltıdır...' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
