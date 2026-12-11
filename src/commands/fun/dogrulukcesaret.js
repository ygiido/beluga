const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType
} = require('discord.js');
const { getRandomTruth, getRandomDare } = require('../../utils/dcData');
const { COLORS } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('dogrulukcesaret')
    .setDescription('Doğruluk mu Cesaret mi? Butonlu eğlenceli parti oyunu!'),

  async execute(interaction) {
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('dc_truth')
        .setLabel('🟢 Doğruluk')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId('dc_dare')
        .setLabel('🔴 Cesaret')
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId('dc_random')
        .setLabel('🎲 Rastgele')
        .setStyle(ButtonStyle.Primary)
    );

    const embed = new EmbedBuilder()
      .setColor(COLORS.PURPLE)
      .setTitle('🎭 Doğruluk mu Cesaret mi?')
      .setDescription(`
<@${interaction.user.id}> parti oyununu başlattı!

Cesaretini topla ve aşağıdaki butonlardan birini seç:
* **🟢 Doğruluk:** Sırlarını dürüstçe itiraf et.
* **🔴 Cesaret:** Verilen eğlenceli görevi yerine getir.
* **🎲 Rastgele:** Kader çarkını çevir!
      `)
      .setThumbnail(ANIMATIONS.social.dice)
      .setFooter({ text: 'Herkes sırayla butonlara tıklayabilir!' })
      .setTimestamp();

    const response = await interaction.reply({ embeds: [embed], components: [row] });

    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 120000
    });

    collector.on('collect', async i => {
      let type = i.customId;
      if (type === 'dc_random') {
        type = Math.random() < 0.5 ? 'dc_truth' : 'dc_dare';
      }

      const isTruth = type === 'dc_truth';
      const question = isTruth ? getRandomTruth() : getRandomDare();

      const resultEmbed = new EmbedBuilder()
        .setColor(isTruth ? COLORS.SUCCESS : COLORS.ERROR)
        .setTitle(isTruth ? '🟢 Doğruluk Sorusu!' : '🔴 Cesaret Görevi!')
        .setDescription(`
**Katılımcı:** <@${i.user.id}>

>>> **${question}**
        `)
        .setThumbnail(ANIMATIONS.social.dice)
        .setFooter({ text: 'Cevabını / görevini sohbete veya ses kanalına sun!' })
        .setTimestamp();

      await i.reply({ embeds: [resultEmbed] });
    });

    collector.on('end', async () => {
      await interaction.editReply({ components: [] }).catch(() => null);
    });
  }
};
