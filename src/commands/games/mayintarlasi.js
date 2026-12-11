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

const TOTAL_TILES = 12;
const MINE_COUNT = 3;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('mayintarlasi')
    .setDescription('Mayın tarlasında elmasları bul, paranı katla veya patla!')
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

    const mineIndices = new Set();
    while (mineIndices.size < MINE_COUNT) {
      mineIndices.add(Math.floor(Math.random() * TOTAL_TILES));
    }

    const revealed = Array(TOTAL_TILES).fill(false);
    let gemsFound = 0;

    function getMultiplier(gems) {
      if (gems === 0) return 1.0;
      return Number((1 + (gems * 0.35) + (gems > 3 ? (gems - 3) * 0.2 : 0)).toFixed(2));
    }

    function buildComponents(gameOver = false, hitIndex = -1) {
      const rows = [];
      for (let r = 0; r < 3; r++) {
        const row = new ActionRowBuilder();
        for (let c = 0; c < 4; c++) {
          const idx = r * 4 + c;
          const btn = new ButtonBuilder().setCustomId(`mine_${idx}`);

          if (gameOver) {
            btn.setDisabled(true);
            if (mineIndices.has(idx)) {
              btn.setLabel(idx === hitIndex ? '💥' : '💣').setStyle(ButtonStyle.Danger);
            } else if (revealed[idx]) {
              btn.setLabel('💎').setStyle(ButtonStyle.Success);
            } else {
              btn.setLabel('⬛').setStyle(ButtonStyle.Secondary);
            }
          } else {
            if (revealed[idx]) {
              btn.setLabel('💎').setStyle(ButtonStyle.Success).setDisabled(true);
            } else {
              btn.setLabel('❓').setStyle(ButtonStyle.Secondary).setDisabled(false);
            }
          }
          row.addComponents(btn);
        }
        rows.push(row);
      }

      const controlRow = new ActionRowBuilder();
      const currentWin = Math.floor(bet * getMultiplier(gemsFound));
      controlRow.addComponents(
        new ButtonBuilder()
          .setCustomId('mine_cashout')
          .setLabel(`💰 Nakit Çek (${formatNumber(currentWin)} Coin - x${getMultiplier(gemsFound)})`)
          .setStyle(ButtonStyle.Primary)
          .setDisabled(gameOver || gemsFound === 0)
      );
      rows.push(controlRow);

      return rows;
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.GOLD)
      .setTitle('💣 Mayın Tarlası')
      .setDescription(`
12 kareden 3 tanesinde gizli mayın var.
Karelere basarak elmasları topla, istediğin zaman **Nakit Çek** butonuna basarak kazancını al!

💎 **Bulunan Elmas:** \`${gemsFound}\`
📈 **Mevcut Çarpan:** \`x${getMultiplier(gemsFound)}\`
💰 **Olası Kazanç:** \`${formatNumber(Math.floor(bet * getMultiplier(gemsFound)))}\` ${COIN}
      `)
      .setFooter({ text: 'Her hamle için 45 saniyen var' })
      .setTimestamp();

    const response = await interaction.reply({
      embeds: [embed],
      components: buildComponents(false)
    });

    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 45000
    });

    collector.on('collect', async i => {
      if (i.user.id !== userId) {
        return i.reply({ content: 'Bu mayın tarlası senin değil!', ephemeral: true });
      }

      if (i.customId === 'mine_cashout') {
        collector.stop('cashout');
        const payout = Math.floor(bet * getMultiplier(gemsFound));
        await userModel.addMoney(userId, payout, 'wallet');
        await userModel.addXp(userId, gemsFound * 10);

        const winEmbed = new EmbedBuilder()
          .setColor(COLORS.SUCCESS)
          .setTitle('💰 Nakit Çekildi!')
          .setDescription(`
Zamanında durdun ve kazancını cüzdanına aktardın!
💎 **Bulunan Elmas:** \`${gemsFound}\`
📈 **Alınan Çarpan:** \`x${getMultiplier(gemsFound)}\`
💰 **Kazanılan:** \`+${formatNumber(payout)}\` ${COIN}
          `)
          .setImage(ANIMATIONS.minesweeper.cashout)
          .setTimestamp();

        return i.update({ embeds: [winEmbed], components: buildComponents(true) });
      }

      const idx = parseInt(i.customId.replace('mine_', ''), 10);

      if (mineIndices.has(idx)) {
        collector.stop('exploded');
        const loseEmbed = new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle('💥 BOOOM! Mayına Bastın!')
          .setDescription(`
Maalesef bir mayını tetikledin ve tüm kazancın havaya uçtu!
💸 **Kayıp:** \`-${formatNumber(bet)}\` ${COIN}
          `)
          .setImage(ANIMATIONS.minesweeper.bomb)
          .setTimestamp();

        return i.update({ embeds: [loseEmbed], components: buildComponents(true, idx) });
      }

      revealed[idx] = true;
      gemsFound += 1;
      collector.resetTimer();

      if (gemsFound === TOTAL_TILES - MINE_COUNT) {
        collector.stop('all_cleared');
        const maxPayout = Math.floor(bet * getMultiplier(gemsFound));
        await userModel.addMoney(userId, maxPayout, 'wallet');
        await userModel.addXp(userId, 50);

        const perfectEmbed = new EmbedBuilder()
          .setColor(COLORS.GOLD)
          .setTitle('🏆 EFSANEVİ! Tüm Elmasları Buldun!')
          .setDescription(`
Tüm mayınları atlatarak haritayı tamamen temizledin!
💰 **Devasa Kazanç:** \`+${formatNumber(maxPayout)}\` ${COIN} (\`x${getMultiplier(gemsFound)}\`)
          `)
          .setImage(ANIMATIONS.slot.jackpot)
          .setTimestamp();

        return i.update({ embeds: [perfectEmbed], components: buildComponents(true) });
      }

      const nextEmbed = new EmbedBuilder()
        .setColor(COLORS.GOLD)
        .setTitle('💣 Mayın Tarlası')
        .setDescription(`
Harika gidiyorsun! Bir elmas daha buldun.

💎 **Bulunan Elmas:** \`${gemsFound}\`
📈 **Mevcut Çarpan:** \`x${getMultiplier(gemsFound)}\`
💰 **Olası Kazanç:** \`${formatNumber(Math.floor(bet * getMultiplier(gemsFound)))}\` ${COIN}
        `)
        .setFooter({ text: 'Devam edebilir veya Nakit Çek ile paranı alabilirsin.' })
        .setTimestamp();

      await i.update({ embeds: [nextEmbed], components: buildComponents(false) });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        const timeoutEmbed = new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle('⏰ Süre Doldu!')
          .setDescription('Hamle yapmadığın için oyun sona erdi ve paran kayboldu.')
          .setTimestamp();
        await interaction.editReply({ embeds: [timeoutEmbed], components: buildComponents(true) }).catch(() => null);
      }
    });
  }
};
