const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

const ROB_COOLDOWN = 30 * 60 * 1000;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('soygun')
    .setDescription('Bir kullanıcının cüzdanından para çalmayı denersiniz (Yüksek risk & ceza!).')
    .addUserOption(opt =>
      opt.setName('hedef')
        .setDescription('Soymak istediğiniz kullanıcı')
        .setRequired(true)
    ),

  async execute(interaction) {
    const robberId = interaction.user.id;
    const targetUser = interaction.options.getUser('hedef');

    if (targetUser.bot) {
      return interaction.reply({ content: '🤖 Botları soyamazsın, botların cebinde sadece kodlar var!', ephemeral: true });
    }

    if (targetUser.id === robberId) {
      return interaction.reply({ content: '🤔 Kendi cebini soymaya çalışmak pek mantıklı değil!', ephemeral: true });
    }

    const robberData = await userModel.getUser(robberId);
    const targetData = await userModel.getUser(targetUser.id);
    const now = Date.now();

    if (robberData.last_rob && now - robberData.last_rob < ROB_COOLDOWN) {
      const remaining = ROB_COOLDOWN - (now - robberData.last_rob);
      const minutes = Math.floor(remaining / (1000 * 60));
      const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
      return interaction.reply({
        content: `🚨 Polisler peşinde! Yeni bir soygun planlamak için **${minutes} dk ${seconds} sn** beklemelisin.`,
        ephemeral: true
      });
    }

    if (robberData.wallet < 500) {
      return interaction.reply({
        content: `❌ Olası bir ceza durumunda ödeyebilmek için cüzdanında en az **500** ${COIN} olmalı!`,
        ephemeral: true
      });
    }

    if (targetData.wallet < 300) {
      return interaction.reply({
        content: `❌ ${targetUser.username} kullanıcısının cüzdanında soyulmaya değer bir para yok (Banka hesaplarına dokunamazsın).`,
        ephemeral: true
      });
    }

    await userModel.updateUserData(robberId, { last_rob: now });

    const isSuccess = Math.random() < 0.45;

    if (isSuccess) {
      const stealRate = 0.15 + (Math.random() * 0.20);
      const stolenAmount = Math.max(100, Math.floor(targetData.wallet * stealRate));

      await userModel.removeMoney(targetUser.id, stolenAmount, 'wallet');
      await userModel.addMoney(robberId, stolenAmount, 'wallet');
      await userModel.addXp(robberId, 25);

      const embed = new EmbedBuilder()
        .setColor(COLORS.SUCCESS)
        .setTitle('🥷 Kusursuz Soygun!')
        .setDescription(`Sessizce yaklaştın ve <@${targetUser.id}> adlı kullanıcının cüzdanından **${formatNumber(stolenAmount)}** ${COIN} çaldın!`)
        .setImage(ANIMATIONS.economy.robSuccess)
        .setFooter({ text: 'Paranı korumak için bankaya yatırmayı unutma!' })
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    } else {
      const penalty = Math.min(robberData.wallet, Math.floor(Math.random() * 301) + 300);
      await userModel.removeMoney(robberId, penalty, 'wallet');
      await userModel.addMoney(targetUser.id, penalty, 'wallet');

      const embed = new EmbedBuilder()
        .setColor(COLORS.ERROR)
        .setTitle('🚨 Yakalandın! Sirenler Çalıyor!')
        .setDescription(`<@${targetUser.id}> seni suçüstü yakaladı! Mahkeme kararıyla mağdura tazminat olarak **${formatNumber(penalty)}** ${COIN} ödedin.`)
        .setImage(ANIMATIONS.economy.robCaught)
        .setTimestamp();

      return interaction.reply({ embeds: [embed] });
    }
  }
};
