const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('transfer')
    .setDescription('Başka bir kullanıcıya güvenli para transferi yaparsınız.')
    .addUserOption(opt =>
      opt.setName('alici')
        .setDescription('Para göndermek istediğiniz kullanıcı')
        .setRequired(true)
    )
    .addIntegerOption(opt =>
      opt.setName('miktar')
        .setDescription('Göndermek istediğiniz miktar')
        .setMinValue(10)
        .setRequired(true)
    ),

  async execute(interaction) {
    const senderId = interaction.user.id;
    const recipient = interaction.options.getUser('alici');
    const amount = interaction.options.getInteger('miktar');

    if (recipient.bot) {
      return interaction.reply({ content: '🤖 Botlar para kabul etmiyor!', ephemeral: true });
    }

    if (recipient.id === senderId) {
      return interaction.reply({ content: '❌ Kendine para transfer edemezsin!', ephemeral: true });
    }

    const senderData = await userModel.getUser(senderId);

    if (senderData.wallet < amount) {
      return interaction.reply({
        content: `❌ Cüzdanında yeterli para yok! Mevcut cüzdanın: **${formatNumber(senderData.wallet)}** ${COIN}`,
        ephemeral: true
      });
    }

    await userModel.removeMoney(senderId, amount, 'wallet');
    await userModel.addMoney(recipient.id, amount, 'wallet');

    const embed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle('💸 Başarılı Transfer')
      .setDescription(`<@${senderId}> kullanıcısı, <@${recipient.id}> kullanıcısına başarıyla **${formatNumber(amount)}** ${COIN} gönderdi!`)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
