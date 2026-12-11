const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType
} = require('discord.js');
const userModel = require('../../database/userModel');
const { getRandomTrivia } = require('../../utils/triviaData');
const { COLORS, COIN } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('trivia')
    .setDescription('Genel kültür ve oyun dünyası bilgi yarışması sorusu cevapla!'),

  async execute(interaction) {
    const userId = interaction.user.id;
    const trivia = getRandomTrivia();
    const letters = ['A', 'B', 'C', 'D'];

    const row = new ActionRowBuilder();
    trivia.options.forEach((opt, idx) => {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`trivia_${idx}`)
          .setLabel(`${letters[idx]}) ${opt}`)
          .setStyle(ButtonStyle.Secondary)
      );
    });

    const embed = new EmbedBuilder()
      .setColor(COLORS.PURPLE)
      .setTitle('🧠 Trivia Bilgi Yarışması')
      .setDescription(`
**Soru:**
>>> ${trivia.question}

Aşağıdaki şıklardan doğru olanı seçmek için **20 saniyen** var!
      `)
      .setThumbnail(ANIMATIONS.social.trivia)
      .setFooter({ text: 'Doğru cevap 200 Coin ve 30 XP kazandırır!' })
      .setTimestamp();

    const response = await interaction.reply({ embeds: [embed], components: [row] });

    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 20000
    });

    collector.on('collect', async i => {
      if (i.user.id !== userId) {
        return i.reply({ content: 'Bu soruyu sen başlatmadın!', ephemeral: true });
      }

      collector.stop('answered');
      const selectedIndex = parseInt(i.customId.replace('trivia_', ''), 10);
      const isCorrect = selectedIndex === trivia.answer;

      const finalRow = new ActionRowBuilder();
      trivia.options.forEach((opt, idx) => {
        const btn = new ButtonBuilder()
          .setCustomId(`trivia_end_${idx}`)
          .setLabel(`${letters[idx]}) ${opt}`)
          .setDisabled(true);

        if (idx === trivia.answer) {
          btn.setStyle(ButtonStyle.Success);
        } else if (idx === selectedIndex && !isCorrect) {
          btn.setStyle(ButtonStyle.Danger);
        } else {
          btn.setStyle(ButtonStyle.Secondary);
        }
        finalRow.addComponents(btn);
      });

      const resultEmbed = new EmbedBuilder();

      if (isCorrect) {
        await userModel.addMoney(userId, 200, 'wallet');
        await userModel.addXp(userId, 30);

        resultEmbed
          .setColor(COLORS.SUCCESS)
          .setTitle('🎉 DOĞRU CEVAP!')
          .setDescription(`
Harika genel kültür! Doğru seçenek **${letters[trivia.answer]}) ${trivia.options[trivia.answer]}** idi.

💰 **Ödül:** \`+200\` ${COIN} ve \`+30 XP\`
          `)
          .setThumbnail(ANIMATIONS.slot.win)
          .setTimestamp();
      } else {
        resultEmbed
          .setColor(COLORS.ERROR)
          .setTitle('❌ YANLIŞ CEVAP!')
          .setDescription(`
Maalesef yanlış şıkkı seçtin.
Doğru cevap: **${letters[trivia.answer]}) ${trivia.options[trivia.answer]}** olacaktı.
          `)
          .setThumbnail(ANIMATIONS.slot.lose)
          .setTimestamp();
      }

      await i.update({ embeds: [resultEmbed], components: [finalRow] });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        const timeoutEmbed = new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle('⏰ Süre Doldu!')
          .setDescription(`Zamanında cevap vermedin! Doğru cevap **${letters[trivia.answer]}) ${trivia.options[trivia.answer]}** idi.`)
          .setTimestamp();

        await interaction.editReply({ embeds: [timeoutEmbed], components: [] }).catch(() => null);
      }
    });
  }
};
