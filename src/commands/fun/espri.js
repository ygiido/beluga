const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getRandomJoke, getRandomFact } = require('../../utils/funData');
const { COLORS } = require('../../utils/embedHelper');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('espri')
    .setDescription('Rastgele soğuk espri veya şaşırtıcı ilginç bir bilgi paylaşır.')
    .addStringOption(opt =>
      opt.setName('tur')
        .setDescription('Espri mi yoksa ilginç bilgi mi istersiniz?')
        .addChoices(
          { name: '🧊 Soğuk Espri', value: 'joke' },
          { name: '🧠 İlginç Bilgi', value: 'fact' }
        )
    ),

  async execute(interaction) {
    const type = interaction.options.getString('tur') || 'joke';

    const embed = new EmbedBuilder();

    if (type === 'fact') {
      const fact = getRandomFact();
      embed
        .setColor(COLORS.PRIMARY)
        .setTitle('🧠 Bunu Biliyor muydunuz?')
        .setDescription(`>>> ${fact}`)
        .setTimestamp();
    } else {
      const joke = getRandomJoke();
      embed
        .setColor(COLORS.WARNING)
        .setTitle('🧊 Soğuk Espri Geldi!')
        .setDescription(`>>> *${joke}*`)
        .setFooter({ text: 'Oda sıcaklığı 5 derece düştü...' })
        .setTimestamp();
    }

    await interaction.reply({ embeds: [embed] });
  }
};
