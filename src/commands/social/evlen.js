const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType
} = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('evlen')
    .setDescription('Bir kullanıcıya romantik bir evlilik teklifi edersiniz!')
    .addUserOption(opt =>
      opt.setName('kullanici')
        .setDescription('Evlilik teklifi etmek istediğiniz kişi')
        .setRequired(true)
    ),

  async execute(interaction) {
    const proposer = interaction.user;
    const partner = interaction.options.getUser('kullanici');

    if (partner.bot) {
      return interaction.reply({ content: '🤖 Botlarla evlenemezsin!', ephemeral: true });
    }

    if (partner.id === proposer.id) {
      return interaction.reply({ content: '❌ Kendinle evlenemezsin!', ephemeral: true });
    }

    const proposerData = await userModel.getUser(proposer.id);
    const partnerData = await userModel.getUser(partner.id);

    if (proposerData.married_to) {
      return interaction.reply({
        content: `❌ Sen zaten <@${proposerData.married_to}> ile evlisin! Önce boşanmalısın (\`/bosan\`).`,
        ephemeral: true
      });
    }

    if (partnerData.married_to) {
      return interaction.reply({
        content: `❌ <@${partner.id}> zaten başka biriyle evli!`,
        ephemeral: true
      });
    }

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`marry_yes_${partner.id}`)
        .setLabel('💍 Kabul Ediyorum!')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`marry_no_${partner.id}`)
        .setLabel('💔 Üzgünüm, Hayır')
        .setStyle(ButtonStyle.Danger)
    );

    const proposalEmbed = new EmbedBuilder()
      .setColor(COLORS.PINK)
      .setTitle('💍 Romantik Bir Evlilik Teklifi!')
      .setDescription(`
<@${partner.id}>, <@${proposer.id}> senin önünde diz çöktü ve bir ömür boyu birlikte olmak için sana evlenme teklif ediyor!

Bu güzel teklife cevabın ne olacak?
      `)
      .setThumbnail(ANIMATIONS.social.wedding)
      .setFooter({ text: 'Cevap vermek için 60 saniyeniz var' })
      .setTimestamp();

    const response = await interaction.reply({
      content: `<@${partner.id}>`,
      embeds: [proposalEmbed],
      components: [row]
    });

    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.Button,
      time: 60000
    });

    collector.on('collect', async i => {
      if (i.user.id !== partner.id) {
        return i.reply({ content: 'Bu teklif senin için değil!', ephemeral: true });
      }

      collector.stop('responded');

      if (i.customId.startsWith('marry_yes_')) {
        await userModel.marry(proposer.id, partner.id);
        await userModel.addXp(proposer.id, 50);
        await userModel.addXp(partner.id, 50);

        const marriedEmbed = new EmbedBuilder()
          .setColor(COLORS.PINK)
          .setTitle('🎉 NİKAH KIYILDI! MUTLULUKLAR!')
          .setDescription(`
💖 <@${partner.id}> teklifi sevinçle kabul etti!
<@${proposer.id}> ile <@${partner.id}> artık resmen evliler!

Gelin çiçeği havaya atıldı, konfetiler patlatıldı! 🥂
          `)
          .setImage(ANIMATIONS.social.wedding)
          .setTimestamp();

        return i.update({ content: null, embeds: [marriedEmbed], components: [] });
      } else {
        const rejectEmbed = new EmbedBuilder()
          .setColor(COLORS.ERROR)
          .setTitle('💔 Teklif Reddedildi...')
          .setDescription(`<@${partner.id}> teklifi kibarca geri çevirdi. Kalpler biraz kırık...`)
          .setThumbnail(ANIMATIONS.slot.lose)
          .setTimestamp();

        return i.update({ content: null, embeds: [rejectEmbed], components: [] });
      }
    });

    collector.on('end', async (_, reason) => {
      if (reason === 'time') {
        await interaction.editReply({ content: '⏰ Teklif zaman aşımına uğradı, bir cevap gelmedi.', embeds: [], components: [] }).catch(() => null);
      }
    });
  }
};
