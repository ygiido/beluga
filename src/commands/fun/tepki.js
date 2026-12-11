const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { getRandomGif } = require('../../utils/gifData');
const { COLORS } = require('../../utils/embedHelper');

const ACTIONS = [
  { name: 'saril', label: '🤗 Sarıl', desc: 'Birine sımsıkı sarılırsınız', text: (u1, u2) => `<@${u1}>, <@${u2}> kişisine sımsıkı sarıldı! 🥰`, gifKey: 'hug' },
  { name: 'tokat', label: '👋 Tokat At', desc: 'Birine Osmanlı tokadı patlatırsınız', text: (u1, u2) => `<@${u1}>, <@${u2}> kişisine okkalı bir tokat attı! 💥`, gifKey: 'slap' },
  { name: 'op', label: '💋 Öp', desc: 'Birine tatlı bir öpücük kondurursunuz', text: (u1, u2) => `<@${u1}>, <@${u2}> kişisini yanağından öptü! 💖`, gifKey: 'kiss' },
  { name: 'patpat', label: '🐾 Başını Okşa', desc: 'Birinin başını şefkatle okşarsınız', text: (u1, u2) => `<@${u1}>, <@${u2}> kişisinin başını sevgiyle okşadı! 🐱`, gifKey: 'pat' },
  { name: 'cak', label: '✋ Beşlik Çak', desc: 'Birine çak bir beşlik yaparsınız', text: (u1, u2) => `<@${u1}> ile <@${u2}> muazzam bir beşlik çaktı! 🤝`, gifKey: 'highfive' },
  { name: 'cay', label: '☕ Çay Ismarla', desc: 'Birine tavşan kanı taze bir çay ısmarlarsınız', text: (u1, u2) => `<@${u1}>, <@${u2}> kişisine sıcacık bir çay ısmarladı! Afiyet olsun 🫖`, gifKey: 'tea' }
];

const slashData = new SlashCommandBuilder()
  .setName('tepki')
  .setDescription('Sunucudaki arkadaşlarınıza hareketli GIF tepkileri gönderin.');

ACTIONS.forEach(action => {
  slashData.addSubcommand(sub =>
    sub.setName(action.name)
      .setDescription(action.desc)
      .addUserOption(opt =>
        opt.setName('kisi')
          .setDescription('Tepkiyi yöneltmek istediğiniz kişi')
          .setRequired(true)
      )
  );
});

// Tekil eylemler (tek başına yapılan)
slashData.addSubcommand(sub =>
  sub.setName('dans')
    .setDescription('Ortalıkta çılgınlar gibi dans edersiniz!')
);
slashData.addSubcommand(sub =>
  sub.setName('agla')
    .setDescription('Hüngür hüngür ağlarsınız!')
);

module.exports = {
  data: slashData,

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const actorId = interaction.user.id;

    if (sub === 'dans') {
      const gifUrl = getRandomGif('dance');
      const embed = new EmbedBuilder()
        .setColor(COLORS.PURPLE)
        .setDescription(`<@${actorId}> kendini müziğin ritmine bıraktı ve dans ediyor! 💃🕺`)
        .setImage(gifUrl)
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    if (sub === 'agla') {
      const gifUrl = getRandomGif('cry');
      const embed = new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setDescription(`<@${actorId}> köşeye çekildi ve hüngür hüngür ağlıyor... 🥺🌧️`)
        .setImage(gifUrl)
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    }

    const targetUser = interaction.options.getUser('kisi');
    const matched = ACTIONS.find(a => a.name === sub);

    if (!matched) return;

    const gifUrl = getRandomGif(matched.gifKey);
    const embed = new EmbedBuilder()
      .setColor(COLORS.PINK)
      .setDescription(matched.text(actorId, targetUser.id))
      .setImage(gifUrl)
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
