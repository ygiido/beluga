const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType
} = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, formatNumber } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

const SUITS = ['♠️', '♥️', '♦️', '♣️'];
const VALUES = [
  { name: 'A', val: 11 },
  { name: '2', val: 2 },
  { name: '3', val: 3 },
  { name: '4', val: 4 },
  { name: '5', val: 5 },
  { name: '6', val: 6 },
  { name: '7', val: 7 },
  { name: '8', val: 8 },
  { name: '9', val: 9 },
  { name: '10', val: 10 },
  { name: 'J', val: 10 },
  { name: 'Q', val: 10 },
  { name: 'K', val: 10 }
];

function drawCard() {
  const suit = SUITS[Math.floor(Math.random() * SUITS.length)];
  const item = VALUES[Math.floor(Math.random() * VALUES.length)];
  return { ...item, suit, display: `\`[${item.name}${suit}]\`` };
}

function calculateScore(hand) {
  let score = hand.reduce((acc, card) => acc + card.val, 0);
  let aces = hand.filter(c => c.name === 'A').length;
  while (score > 21 && aces > 0) {
    score -= 10;
    aces -= 1;
  }
  return score;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('blackjack')
    .setDescription('Krupiyeye karşı 21 (Blackjack) oyna!')
    .addIntegerOption(opt =>
      opt.setName('bahis')
        .setDescription('Yatırmak istediğiniz miktar')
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

    let playerHand = [drawCard(), drawCard()];
    let dealerHand = [drawCard(), drawCard()];

    let playerScore = calculateScore(playerHand);
    let dealerScore = calculateScore(dealerHand);

    // İlk elden Blackjack kontrolü
    if (playerScore === 21) {
      const win = Math.floor(bet * 2.5);
      await userModel.addMoney(userId, win, 'wallet');
      await userModel.addXp(userId, 30);

      const naturalEmbed = new EmbedBuilder()
        .setColor(COLORS.GOLD)
        .setTitle('🃏 DOĞAL BLACKJACK (21)!')
        .setDescription(`
**Senin Elin:** ${playerHand.map(c => c.display).join(' ')} \`(${playerScore})\`
**Krupiyenin Eli:** ${dealerHand.map(c => c.display).join(' ')} \`(${dealerScore})\`

🌟 İlk dağıtımda tam 21 yaptın!
💰 **Kazancın:** \`+${formatNumber(win)}\` ${COIN}
        `)
        .setImage(ANIMATIONS.slot.jackpot)
        .setTimestamp();

      return interaction.reply({ embeds: [naturalEmbed] });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`bj_hit_${userId}`)
        .setLabel('🃏 Kart Çek (Hit)')
        .setStyle(ButtonStyle.Primary),
      new ButtonBuilder()
        .setCustomId(`bj_stand_${userId}`)
        .setLabel('✋ Kal (Stand)')
        .setStyle(ButtonStyle.Secondary)
    );

    const gameEmbed = new EmbedBuilder()
      .setColor(COLORS.PURPLE)
      .setTitle('🃏 Blackjack Masası')
      .setDescription(`
**Senin Elin:** ${playerHand.map(c => c.display).join(' ')} (Toplam: **${playerScore}**)
**Krupiyenin Eli:** ${dealerHand[0].display} \`[ ? ]\`

Ne yapmak istersin? Kart çekip 21'e yaklaş veya elinde kal!
      `)
      .setThumbnail(ANIMATIONS.blackjack.table)
      .setFooter({ text: `Bahis: ${formatNumber(bet)} coin • Karar vermek için 45 saniyen var` })
      .setTimestamp();

    const response = await interaction.reply({ embeds: [gameEmbed], components: [row] });

    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 45000
    });

    collector.on('collect', async i => {
      if (i.user.id !== userId) {
        return i.reply({ content: 'Bu senin oyunun değil!', ephemeral: true });
      }

      if (i.customId.startsWith('bj_hit_')) {
        playerHand.push(drawCard());
        playerScore = calculateScore(playerHand);

        if (playerScore > 21) {
          collector.stop('bust');
          const bustEmbed = new EmbedBuilder()
            .setColor(COLORS.ERROR)
            .setTitle('💥 21\'i Geçtin (Bust)!')
            .setDescription(`
**Senin Elin:** ${playerHand.map(c => c.display).join(' ')} (Toplam: **${playerScore}**)
**Krupiyenin Eli:** ${dealerHand.map(c => c.display).join(' ')} (Toplam: **${dealerScore}**)

21'i aştığın için oyunu ve bahsini kaybettin.
💸 **Kayıp:** \`-${formatNumber(bet)}\` ${COIN}
            `)
            .setThumbnail(ANIMATIONS.slot.lose)
            .setTimestamp();

          return i.update({ embeds: [bustEmbed], components: [] });
        } else if (playerScore === 21) {
          collector.stop('stand');
          await finishDealerTurn(i);
        } else {
          const updateEmbed = new EmbedBuilder()
            .setColor(COLORS.PURPLE)
            .setTitle('🃏 Blackjack Masası')
            .setDescription(`
**Senin Elin:** ${playerHand.map(c => c.display).join(' ')} (Toplam: **${playerScore}**)
**Krupiyenin Eli:** ${dealerHand[0].display} \`[ ? ]\`
            `)
            .setThumbnail(ANIMATIONS.blackjack.table)
            .setFooter({ text: `Bahis: ${formatNumber(bet)} coin` })
            .setTimestamp();

          return i.update({ embeds: [updateEmbed], components: [row] });
        }
      } else if (i.customId.startsWith('bj_stand_')) {
        collector.stop('stand');
        await finishDealerTurn(i);
      }
    });

    async function finishDealerTurn(i) {
      while (dealerScore < 17) {
        dealerHand.push(drawCard());
        dealerScore = calculateScore(dealerHand);
      }

      let resultDesc = '';
      let resultColor = COLORS.PRIMARY;
      let gifUrl = null;

      if (dealerScore > 21) {
        const win = bet * 2;
        await userModel.addMoney(userId, win, 'wallet');
        await userModel.addXp(userId, 25);
        resultColor = COLORS.SUCCESS;
        gifUrl = ANIMATIONS.slot.win;
        resultDesc = `🎉 Krupiye 21'i aştı (**${dealerScore}**)! Oyunu sen kazandın!\n💰 **Kazancın:** \`+${formatNumber(win)}\` ${COIN}`;
      } else if (playerScore > dealerScore) {
        const win = bet * 2;
        await userModel.addMoney(userId, win, 'wallet');
        await userModel.addXp(userId, 25);
        resultColor = COLORS.SUCCESS;
        gifUrl = ANIMATIONS.slot.win;
        resultDesc = `🎉 Krupiyeden daha yüksek yaptın (**${playerScore}** > **${dealerScore}**)!\n💰 **Kazancın:** \`+${formatNumber(win)}\` ${COIN}`;
      } else if (playerScore < dealerScore) {
        resultColor = COLORS.ERROR;
        gifUrl = ANIMATIONS.slot.lose;
        resultDesc = `💀 Krupiye senden daha yüksek yaptı (**${dealerScore}** > **${playerScore}**). Kaybettin!\n💸 **Kayıp:** \`-${formatNumber(bet)}\` ${COIN}`;
      } else {
        await userModel.addMoney(userId, bet, 'wallet');
        resultColor = COLORS.WARNING;
        resultDesc = `🤝 Berabere (**${playerScore}** - **${dealerScore}**)! Bahsin iade edildi.`;
      }

      const finalEmbed = new EmbedBuilder()
        .setColor(resultColor)
        .setTitle('🃏 Oyun Sona Erdi!')
        .setDescription(`
**Senin Elin:** ${playerHand.map(c => c.display).join(' ')} (Toplam: **${playerScore}**)
**Krupiyenin Eli:** ${dealerHand.map(c => c.display).join(' ')} (Toplam: **${dealerScore}**)

${resultDesc}
        `)
        .setThumbnail(gifUrl)
        .setTimestamp();

      await i.update({ embeds: [finalEmbed], components: [] });
    }

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        const timeoutEmbed = new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle('⏰ Süre Doldu')
          .setDescription(`Zamanında hamle yapmadığın için masa kapandı ve bahsini kaybettin.`)
          .setTimestamp();
        await interaction.editReply({ embeds: [timeoutEmbed], components: [] }).catch(() => null);
      }
    });
  }
};
