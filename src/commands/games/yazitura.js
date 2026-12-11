const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('yazitura')
    .setDescription('Yazı mı tura mı? Parayı havaya at ve şansını katla!')
    .addStringOption(opt =>
      opt.setName('tahmin')
        .setDescription('Tahmininiz: Yazı veya Tura')
        .addChoices(
          { name: '🪙 Yazı', value: 'yazi' },
          { name: '🪙 Tura', value: 'tura' }
        )
        .setRequired(true)
    )
    .addIntegerOption(opt =>
      opt.setName('bahis')
        .setDescription('Bahis miktarı')
        .setMinValue(20)
        .setMaxValue(50000)
        .setRequired(true)
    ),

  async execute(interaction) {
    const userId = interaction.user.id;
    const guess = interaction.options.getString('tahmin');
    const bet = interaction.options.getInteger('bahis');
    const userData = await userModel.getUser(userId);

    if (userData.wallet < bet) {
      return interaction.reply({
        content: `❌ Bu bahis için yeterli paran yok! Cüzdanın: **${formatNumber(userData.wallet)}** ${COIN}`,
        ephemeral: true
      });
    }

    await userModel.removeMoney(userId, bet, 'wallet');

    const flippingEmbed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle('🪙 Madeni Para Havada Dönüyor!')
      .setDescription(`**Tahminin:** \`${guess === 'yazi' ? 'YAZI' : 'TURA'}\`\n**Bahis:** \`${formatNumber(bet)}\` ${COIN}\n\n*Para hızla dönerek yere düşüyor...*`)
      .setImage(ANIMATIONS.coin.flipping)
      .setTimestamp();

    await interaction.reply({ embeds: [flippingEmbed] });

    setTimeout(async () => {
      const outcome = Math.random() < 0.5 ? 'yazi' : 'tura';
      const outcomeName = outcome === 'yazi' ? 'YAZI' : 'TURA';
      const guessName = guess === 'yazi' ? 'YAZI' : 'TURA';

      const resultEmbed = new EmbedBuilder();

      if (guess === outcome) {
        const win = bet * 2;
        await userModel.addMoney(userId, win, 'wallet');
        await userModel.addXp(userId, 15);

        resultEmbed
          .setColor(COLORS.SUCCESS)
          .setTitle('🪙 TEBRİKLER KAZANDIN!')
          .setDescription(`
Para düştü: 🥇 **${outcomeName}**!
Senin seçimin: **${guessName}**

🎉 Harika bir sezi! Paran anında ikiye katlandı!
💰 **Kazanç:** \`+${formatNumber(win)}\` ${COIN}
          `)
          .setThumbnail(ANIMATIONS.coin.goldFlip)
          .setTimestamp();
      } else {
        resultEmbed
          .setColor(COLORS.ERROR)
          .setTitle('🪙 KAYBETTİN!')
          .setDescription(`
Para düştü: 🥈 **${outcomeName}**!
Senin seçimin: **${guessName}**

Maalesef madeni para bu kez ters düştü.
💸 **Kayıp:** \`-${formatNumber(bet)}\` ${COIN}
          `)
          .setFooter({ text: 'Tekrar dene ve paranı geri kazan!' })
          .setTimestamp();
      }

      await interaction.editReply({ embeds: [resultEmbed] }).catch(() => null);
    }, 1500);
  }
};
