const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS } = require('../../utils/embedHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('bosan')
    .setDescription('Mevcut evliliğinizi resmi olarak sonlandırırsınız.'),

  async execute(interaction) {
    const userId = interaction.user.id;
    const userData = await userModel.getUser(userId);

    if (!userData.married_to) {
      return interaction.reply({
        content: '❌ Zaten kimseyle evli değilsin!',
        ephemeral: true
      });
    }

    const exPartnerId = userData.married_to;
    await userModel.divorce(userId);

    const embed = new EmbedBuilder()
      .setColor(COLORS.ERROR)
      .setTitle('📜 Boşanma Protokolü Onaylandı')
      .setDescription(`
<@${userId}> ile <@${exPartnerId}> arasındaki evlilik tek celsede sonlandırıldı.

Artık ikiniz de bekarsınız. Yollarınız açık olsun...
      `)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
