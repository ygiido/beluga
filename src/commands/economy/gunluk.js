const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

const COOLDOWN_MS = 24 * 60 * 60 * 1000;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('gunluk')
    .setDescription('Her 24 saatte bir ücretsiz günlük maaşınızı ve XP ödülünüzü alırsınız.'),

  async execute(interaction) {
    const userId = interaction.user.id;
    const userData = await userModel.getUser(userId);
    const now = Date.now();

    if (userData.last_daily && now - userData.last_daily < COOLDOWN_MS) {
      const remainingTime = COOLDOWN_MS - (now - userData.last_daily);
      const hours = Math.floor(remainingTime / (1000 * 60 * 60));
      const minutes = Math.floor((remainingTime % (1000 * 60 * 60)) / (1000 * 60));

      const cooldownEmbed = new EmbedBuilder()
        .setColor(COLORS.WARNING)
        .setTitle('⏳ Günlük Maaşını Zaten Aldın!')
        .setDescription(`Hazine sandığı kapalı. Tekrar günlük ödül alabilmek için **${hours} saat ${minutes} dakika** beklemelisin.`)
        .setTimestamp();

      return interaction.reply({ embeds: [cooldownEmbed], ephemeral: true });
    }

    const rewardCoin = 2500;
    const rewardXp = 50;

    await userModel.addMoney(userId, rewardCoin, 'wallet');
    const xpResult = await userModel.addXp(userId, rewardXp);
    await userModel.updateUserData(userId, { last_daily: now });

    let desc = `Tebrikler! Günlük hazine sandığı açıldı ve cüzdanına **+${formatNumber(rewardCoin)}** ${COIN} ile **+${rewardXp} XP** eklendi!`;
    if (xpResult.leveledUp) {
      desc += `\n\n🎉 **TEBRİKLER! Seviye atladın!** Yeni Seviyen: **Level ${xpResult.newLevel}**`;
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle('🎁 Günlük Hazine Sandığı Açıldı!')
      .setDescription(desc)
      .setImage(ANIMATIONS.economy.daily)
      .setFooter({ text: 'Her gün gelerek serini koru ve zenginler listesine tırman!' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
