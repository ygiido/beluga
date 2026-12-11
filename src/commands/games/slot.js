const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

const SLOTS = ['🍒', '🍋', '🍇', '🔔', '💎', '7️⃣'];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('slot')
    .setDescription('Şansını dene ve slot makinesini çevir!')
    .addIntegerOption(opt =>
      opt.setName('bahis')
        .setDescription('Yatırmak istediğiniz coin miktarı')
        .setMinValue(50)
        .setMaxValue(50000)
        .setRequired(true)
    ),

  async execute(interaction) {
    const userId = interaction.user.id;
    const bet = interaction.options.getInteger('bahis');
    const userData = await userModel.getUser(userId);

    if (userData.wallet < bet) {
      return interaction.reply({
        content: `❌ Bu bahis için yeterli paran yok! Cüzdanın: **${formatNumber(userData.wallet)}** ${COIN}`,
        ephemeral: true
      });
    }

    await userModel.removeMoney(userId, bet, 'wallet');

    // 1. Animasyonlu dönen slot görseli
    const initialEmbed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle('🎰 Slot Çarkları Hızla Dönüyor...')
      .setDescription(`
━━━━━━━━━━━━━━━━━━━━
┃  🌀  ┃  🌀  ┃  🌀  ┃
━━━━━━━━━━━━━━━━━━━━
**Yatırılan Bahis:** \`${formatNumber(bet)}\` ${COIN}
*Makaralar dönüyor, nefesler tutuldu...*
      `)
      .setImage(ANIMATIONS.slot.spinning)
      .setTimestamp();

    await interaction.reply({ embeds: [initialEmbed] });

    // 2. 1.8 saniye sonra sonucu açıkla
    setTimeout(async () => {
      const s1 = SLOTS[Math.floor(Math.random() * SLOTS.length)];
      const s2 = SLOTS[Math.floor(Math.random() * SLOTS.length)];
      const s3 = SLOTS[Math.floor(Math.random() * SLOTS.length)];

      let winMultiplier = 0;
      let winText = '';

      if (s1 === s2 && s2 === s3) {
        if (s1 === '7️⃣') {
          winMultiplier = 10;
          winText = '🚨 **BÜYÜK İKRAMİYE (JACKPOT)! x10 Kazandın!** 🚨';
        } else if (s1 === '💎') {
          winMultiplier = 7;
          winText = '💎 **ELMAS KOMBİNASYONU! x7 Kazandın!**';
        } else if (s1 === '🔔') {
          winMultiplier = 5;
          winText = '🔔 **ÇAN KOMBİNASYONU! x5 Kazandın!**';
        } else {
          winMultiplier = 3;
          winText = '🍒 **MEYVE ŞÖLENİ! x3 Kazandın!**';
        }
      } else if (s1 === s2 || s2 === s3 || s1 === s3) {
        winMultiplier = 1.5;
        winText = '✨ **2 Eşleşme Yakaladın! x1.5 Kazandın!**';
      }

      const totalWin = Math.floor(bet * winMultiplier);
      const resultEmbed = new EmbedBuilder();

      if (winMultiplier > 0) {
        await userModel.addMoney(userId, totalWin, 'wallet');
        await userModel.addXp(userId, 20);

        resultEmbed
          .setColor(COLORS.GOLD)
          .setTitle('🎰 TEBRİKLER KAZANDIN!')
          .setDescription(`
━━━━━━━━━━━━━━━━━━━━
┃   ${s1}   ┃   ${s2}   ┃   ${s3}   ┃
━━━━━━━━━━━━━━━━━━━━
${winText}
💰 **Net Kazanç:** \`+${formatNumber(totalWin)}\` ${COIN}
          `)
          .setImage(winMultiplier >= 5 ? ANIMATIONS.slot.jackpot : ANIMATIONS.slot.win)
          .setTimestamp();
      } else {
        resultEmbed
          .setColor(COLORS.ERROR)
          .setTitle('🎰 Şans Bir Dahaki Sefere...')
          .setDescription(`
━━━━━━━━━━━━━━━━━━━━
┃   ${s1}   ┃   ${s2}   ┃   ${s3}   ┃
━━━━━━━━━━━━━━━━━━━━
Hiçbir eşleşme yakalanamadı.
💸 **Kayıp:** \`-${formatNumber(bet)}\` ${COIN}
          `)
          .setThumbnail(ANIMATIONS.slot.lose)
          .setFooter({ text: 'Şansını tekrar dene, jackpot seni bekliyor!' })
          .setTimestamp();
      }

      await interaction.editReply({ embeds: [resultEmbed] }).catch(() => null);
    }, 1800);
  }
};
