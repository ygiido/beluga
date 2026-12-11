const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

const WORK_COOLDOWN = 15 * 60 * 1000;

const JOBS = [
  "Yazılımcı olarak bir freelance projeyi tamamladın",
  "Discord sunucularında moderatörlük yaptın",
  "Mahalledeki kafede barista olarak vardiyanı tamamladın",
  "Grafik tasarım yarışmasında birinci oldun",
  "Kripto para trade ederek ufak bir kar elde ettin",
  "YouTube'a video yükleyip reklam geliri kazandın",
  "Oto yıkamada arabaları pırıl pırıl yaptın",
  "Sokak hayvanları için bağış toplarken komisyon aldın",
  "E-spor turnuvasında çeyrek finale yükseldin"
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('calis')
    .setDescription('Bir işte çalışarak para ve tecrübe (XP) kazanırsınız (15 dk bekleme süresi).'),

  async execute(interaction) {
    const userId = interaction.user.id;
    const userData = await userModel.getUser(userId);
    const now = Date.now();

    if (userData.last_work && now - userData.last_work < WORK_COOLDOWN) {
      const remainingTime = WORK_COOLDOWN - (now - userData.last_work);
      const minutes = Math.floor(remainingTime / (1000 * 60));
      const seconds = Math.floor((remainingTime % (1000 * 60)) / 1000);

      const cdEmbed = new EmbedBuilder()
        .setColor(COLORS.WARNING)
        .setTitle('😴 Çok Yoruldun!')
        .setDescription(`Biraz dinlenmelisin. Yeniden çalışmak için **${minutes} dk ${seconds} sn** beklemelisin.`)
        .setTimestamp();

      return interaction.reply({ embeds: [cdEmbed], ephemeral: true });
    }

    const earned = Math.floor(Math.random() * 501) + 300;
    const earnedXp = Math.floor(Math.random() * 16) + 15;
    const jobDescription = JOBS[Math.floor(Math.random() * JOBS.length)];

    await userModel.addMoney(userId, earned, 'wallet');
    const xpResult = await userModel.addXp(userId, earnedXp);
    await userModel.updateUserData(userId, { last_work: now });

    let desc = `💼 **${jobDescription}**\n\n💰 **Kazanılan:** \`+${formatNumber(earned)}\` ${COIN}\n⭐ **Deneyim:** \`+${earnedXp} XP\``;
    if (xpResult.leveledUp) {
      desc += `\n\n🎉 **SEVİYE ATLADIN!** Yeni Seviyen: **Level ${xpResult.newLevel}**!`;
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle('🔨 Mesai Başarıyla Tamamlandı!')
      .setDescription(desc)
      .setImage(ANIMATIONS.economy.work)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
