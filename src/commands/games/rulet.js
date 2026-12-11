const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

const RED_NUMBERS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('rulet')
    .setDescription('Rulet masasında renge veya sayıya bahis oynayın.')
    .addIntegerOption(opt =>
      opt.setName('bahis')
        .setDescription('Yatırmak istediğiniz coin miktarı')
        .setMinValue(50)
        .setMaxValue(50000)
        .setRequired(true)
    )
    .addStringOption(opt =>
      opt.setName('secim')
        .setDescription('Bahis türünüz: Renk (kırmızı/siyah) veya doğrudan bir sayı (0-36)')
        .setRequired(true)
    ),

  async execute(interaction) {
    const userId = interaction.user.id;
    const bet = interaction.options.getInteger('bahis');
    const choiceInput = interaction.options.getString('secim').toLowerCase().trim();
    const userData = await userModel.getUser(userId);

    if (userData.wallet < bet) {
      return interaction.reply({
        content: `❌ Bu bahis için yeterli paran yok! Cüzdanın: **${formatNumber(userData.wallet)}** ${COIN}`,
        ephemeral: true
      });
    }

    let betType = null;
    let betValue = null;

    if (choiceInput === 'kırmızı' || choiceInput === 'kirmizi' || choiceInput === 'red') {
      betType = 'color';
      betValue = 'red';
    } else if (choiceInput === 'siyah' || choiceInput === 'black') {
      betType = 'color';
      betValue = 'black';
    } else {
      const num = parseInt(choiceInput, 10);
      if (!isNaN(num) && num >= 0 && num <= 36) {
        betType = 'number';
        betValue = num;
      } else {
        return interaction.reply({
          content: '❌ Geçersiz seçim! Lütfen `kırmızı`, `siyah` veya `0-36` arası bir sayı girin.',
          ephemeral: true
        });
      }
    }

    await userModel.removeMoney(userId, bet, 'wallet');

    // 1. Dönen rulet çarkı animasyonu
    const spinningEmbed = new EmbedBuilder()
      .setColor(COLORS.PURPLE)
      .setTitle('🎡 Rulet Çarkı Dönüyor...')
      .setDescription(`
**Bahis:** \`${formatNumber(bet)}\` ${COIN}
**Tahmin:** \`${choiceInput.toUpperCase()}\`

*Beyaz top fırlatıldı, ceplerin üzerinde sekiyor...*
      `)
      .setImage(ANIMATIONS.roulette.spinning)
      .setTimestamp();

    await interaction.reply({ embeds: [spinningEmbed] });

    setTimeout(async () => {
      const rolledNumber = Math.floor(Math.random() * 37);
      let rolledColor = 'green';
      let colorEmoji = '🟢';

      if (rolledNumber !== 0) {
        if (RED_NUMBERS.includes(rolledNumber)) {
          rolledColor = 'red';
          colorEmoji = '🔴';
        } else {
          rolledColor = 'black';
          colorEmoji = '⚫';
        }
      }

      let isWin = false;
      let multiplier = 0;

      if (betType === 'color') {
        if (betValue === rolledColor) {
          isWin = true;
          multiplier = 2;
        }
      } else if (betType === 'number') {
        if (betValue === rolledNumber) {
          isWin = true;
          multiplier = 36;
        }
      }

      const embed = new EmbedBuilder();

      if (isWin) {
        const winAmount = bet * multiplier;
        await userModel.addMoney(userId, winAmount, 'wallet');
        await userModel.addXp(userId, 25);

        embed
          .setColor(COLORS.SUCCESS)
          .setTitle('🎡 RULET KAZANDIN!')
          .setDescription(`
Top durdu: ${colorEmoji} **${rolledNumber}** (${rolledColor === 'red' ? 'Kırmızı' : rolledColor === 'black' ? 'Siyah' : 'Yeşil - Sıfır'})
Tahminin: **${choiceInput.toUpperCase()}**

🎉 İnanılmaz bir his!
💰 **Kazancın:** \`+${formatNumber(winAmount)}\` ${COIN} (\`${multiplier}x\`)
          `)
          .setThumbnail(ANIMATIONS.slot.win)
          .setTimestamp();
      } else {
        embed
          .setColor(COLORS.ERROR)
          .setTitle('🎡 Rulet Sonucu: Kaybettin')
          .setDescription(`
Top durdu: ${colorEmoji} **${rolledNumber}** (${rolledColor === 'red' ? 'Kırmızı' : rolledColor === 'black' ? 'Siyah' : 'Yeşil - Sıfır'})
Tahminin: **${choiceInput.toUpperCase()}**

💸 **Kayıp:** \`-${formatNumber(bet)}\` ${COIN}
          `)
          .setTimestamp();
      }

      await interaction.editReply({ embeds: [embed] }).catch(() => null);
    }, 1800);
  }
};
