const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN } = require('../../utils/embedHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sayitahmin')
    .setDescription('Botun aklından tuttuğu 1-100 arasındaki sayıyı tahmin et!'),

  async execute(interaction) {
    const userId = interaction.user.id;
    const targetNumber = Math.floor(Math.random() * 100) + 1;
    let attemptsLeft = 6;

    const startEmbed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle('🔢 Sayı Tahmin Oyunu Başladı!')
      .setDescription(`
Aklımdan **1 ile 100 arasında** bir sayı tuttum!
Bu sayıyı bulmak için toplam **${attemptsLeft} hakkın** var.

Tahminini **bu kanala sadece bir sayı olarak** yaz! (Örn: \`42\`)
      `)
      .setFooter({ text: 'Tahmin etmek için 45 saniyen var' })
      .setTimestamp();

    await interaction.reply({ embeds: [startEmbed] });

    const filter = m => m.author.id === userId && !isNaN(parseInt(m.content.trim(), 10));
    const collector = interaction.channel.createMessageCollector({
      filter,
      time: 60000
    });

    collector.on('collect', async m => {
      const guess = parseInt(m.content.trim(), 10);
      attemptsLeft -= 1;

      if (guess === targetNumber) {
        collector.stop('guessed');
        const rewardCoin = (attemptsLeft + 1) * 100;
        await userModel.addMoney(userId, rewardCoin, 'wallet');
        await userModel.addXp(userId, 30);

        const winEmbed = new EmbedBuilder()
          .setColor(COLORS.SUCCESS)
          .setTitle('🎯 BİNGO! Doğru Tahmin!')
          .setDescription(`
Aklımdaki sayı tam olarak **${targetNumber}** idi!
Kalan Hak: **${attemptsLeft}**
💰 **Ödül:** \`+${rewardCoin}\` ${COIN} ve \`+30 XP\`
          `)
          .setTimestamp();

        return m.reply({ embeds: [winEmbed] });
      }

      if (attemptsLeft <= 0) {
        collector.stop('lost');
        const loseEmbed = new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle('💀 Hakların Bitti!')
          .setDescription(`Aklımdaki sayı **${targetNumber}** idi. Bir dahaki sefere bol şans!`)
          .setTimestamp();

        return m.reply({ embeds: [loseEmbed] });
      }

      const hint = guess < targetNumber ? '📈 DAHA BÜYÜK bir sayı söyle!' : '📉 DAHA KÜÇÜK bir sayı söyle!';
      await m.reply({
        content: `${hint} (Kalan hakkın: **${attemptsLeft}**)`
      });
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        await interaction.followUp({ content: `⏰ Süre doldu! Aklımdaki sayı **${targetNumber}** idi.` }).catch(() => null);
      }
    });
  }
};
