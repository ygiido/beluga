const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS } = require('../../utils/embedHelper');

const REP_COOLDOWN = 24 * 60 * 60 * 1000; // 24 saat

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rep')
    .setDescription('Bir kullanıcıya itibar (+1 Rep) puanı verirsiniz (Günde 1 kez).')
    .addUserOption(opt =>
      opt.setName('kullanici')
        .setDescription('İtibar puanı vermek istediğiniz kişi')
        .setRequired(true)
    ),

  async execute(interaction) {
    const senderId = interaction.user.id;
    const recipient = interaction.options.getUser('kullanici');

    if (recipient.bot) {
      return interaction.reply({ content: '🤖 Botların rep puana ihtiyacı yoktur!', ephemeral: true });
    }

    if (recipient.id === senderId) {
      return interaction.reply({ content: '❌ Kendine itibar puanı veremezsin!', ephemeral: true });
    }

    const senderData = await userModel.getUser(senderId);
    const now = Date.now();

    if (senderData.last_rep && now - senderData.last_rep < REP_COOLDOWN) {
      const remaining = REP_COOLDOWN - (now - senderData.last_rep);
      const hours = Math.floor(remaining / (1000 * 60 * 60));
      const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));

      return interaction.reply({
        content: `⏳ Tekrar birine rep verebilmek için **${hours} saat ${minutes} dakika** beklemelisin.`,
        ephemeral: true
      });
    }

    await userModel.updateUserData(senderId, { last_rep: now });
    const recipientData = await userModel.getUser(recipient.id);
    await userModel.updateUserData(recipient.id, { rep: (recipientData.rep || 0) + 1 });
    await userModel.addXp(recipient.id, 25);

    const embed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle('🎖️ İtibar (Rep) Verildi!')
      .setDescription(`
<@${senderId}>, <@${recipient.id}> kullanıcısına **+1 İtibar Puanı** verdi!
Toplam İtibar Puanı: **${(recipientData.rep || 0) + 1} Rep**
      `)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
