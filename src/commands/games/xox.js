const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType
} = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN } = require('../../utils/embedHelper');

const WIN_CONDITIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Satırlar
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Sütunlar
  [0, 4, 8], [2, 4, 6]             // Çaprazlar
];

function checkWinner(board) {
  for (const combo of WIN_CONDITIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  if (board.every(cell => cell !== null)) {
    return 'draw';
  }
  return null;
}

function renderBoard(board, disabled = false) {
  const rows = [];
  for (let r = 0; r < 3; r++) {
    const row = new ActionRowBuilder();
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const cellVal = board[idx];

      const btn = new ButtonBuilder()
        .setCustomId(`xox_${idx}`)
        .setDisabled(disabled || cellVal !== null);

      if (cellVal === 'X') {
        btn.setLabel('X').setStyle(ButtonStyle.Danger);
      } else if (cellVal === 'O') {
        btn.setLabel('O').setStyle(ButtonStyle.Primary);
      } else {
        btn.setLabel(' ').setStyle(ButtonStyle.Secondary);
      }
      row.addComponents(btn);
    }
    rows.push(row);
  }
  return rows;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('xox')
    .setDescription('Bir arkadaşına XOX (Tic-Tac-Toe) meydan okuması başlat!')
    .addUserOption(opt =>
      opt.setName('rakip')
        .setDescription('Oynamak istediğiniz rakip')
        .setRequired(true)
    ),

  async execute(interaction) {
    const player1 = interaction.user;
    const player2 = interaction.options.getUser('rakip');

    if (player2.bot) {
      return interaction.reply({ content: '🤖 Botlarla XOX oynayamazsın, bir arkadaşını etiketle!', ephemeral: true });
    }

    if (player2.id === player1.id) {
      return interaction.reply({ content: '❌ Kendine meydan okuyamazsın!', ephemeral: true });
    }

    const board = Array(9).fill(null);
    let currentTurn = player1.id; // İlk sıra X (player1)

    const embed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle('❌⭕ XOX (Tic-Tac-Toe) Karşılaşması!')
      .setDescription(`
**X:** <@${player1.id}>
**O:** <@${player2.id}>

Sıra: <@${currentTurn}> (\`${currentTurn === player1.id ? 'X' : 'O'}\`)
      `)
      .setTimestamp();

    const response = await interaction.reply({
      content: `<@${player1.id}> vs <@${player2.id}>`,
      embeds: [embed],
      components: renderBoard(board)
    });

    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60000 // 1 dakika hamle süresi
    });

    collector.on('collect', async i => {
      if (i.user.id !== currentTurn) {
        if (i.user.id === player1.id || i.user.id === player2.id) {
          return i.reply({ content: '⏳ Şu an senin sıran değil!', ephemeral: true });
        }
        return i.reply({ content: 'Bu maçta oynamıyorsun!', ephemeral: true });
      }

      const idx = parseInt(i.customId.replace('xox_', ''), 10);
      if (board[idx] !== null) {
        return i.reply({ content: 'Bu kare zaten dolu!', ephemeral: true });
      }

      const symbol = currentTurn === player1.id ? 'X' : 'O';
      board[idx] = symbol;

      const winner = checkWinner(board);

      if (winner) {
        collector.stop('winner');
        let finishDesc = '';
        let color = COLORS.SUCCESS;

        if (winner === 'draw') {
          finishDesc = '🤝 **Oyun Berabere Bitti!** Her iki taraf da çok iyi mücadele etti.';
          color = COLORS.WARNING;
        } else {
          const winnerUser = winner === 'X' ? player1 : player2;
          finishDesc = `👑 **TEBRİKLER!** <@${winnerUser.id}> (\`${winner}\`) maçı kazandı!\n💰 **Ödül:** \`+250\` ${COIN} ve \`+30 XP\`!`;
          await userModel.addMoney(winnerUser.id, 250, 'wallet');
          await userModel.addXp(winnerUser.id, 30);
        }

        const winEmbed = new EmbedBuilder()
          .setColor(color)
          .setTitle('❌⭕ XOX Maçı Tamamlandı!')
          .setDescription(`
**X:** <@${player1.id}>
**O:** <@${player2.id}>

${finishDesc}
          `)
          .setTimestamp();

        return i.update({ embeds: [winEmbed], components: renderBoard(board, true) });
      }

      // Sırayı değiştir
      currentTurn = currentTurn === player1.id ? player2.id : player1.id;
      collector.resetTimer();

      const nextEmbed = new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setTitle('❌⭕ XOX (Tic-Tac-Toe) Karşılaşması!')
        .setDescription(`
**X:** <@${player1.id}>
**O:** <@${player2.id}>

Sıra: <@${currentTurn}> (\`${currentTurn === player1.id ? 'X' : 'O'}\`)
        `)
        .setTimestamp();

      await i.update({ embeds: [nextEmbed], components: renderBoard(board) });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        const timeoutEmbed = new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle('⏰ Süre Doldu')
          .setDescription('Oyuncular zamanında hamle yapmadığı için oyun iptal edildi.')
          .setTimestamp();
        await interaction.editReply({ embeds: [timeoutEmbed], components: renderBoard(board, true) }).catch(() => null);
      }
    });
  }
};
