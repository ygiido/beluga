const {
  SlashCommandBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  PermissionFlagsBits,
  ChannelType
} = require('discord.js');
const guildModel = require('../../database/guildModel');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('itiraf')
    .setDescription('Kimliğiniz tamamen gizli kalacak şekilde anonim bir itiraf gönderin.')
    .addSubcommand(sub =>
      sub.setName('gonder')
        .setDescription('Anonim bir itiraf yazmak için formu açar.')
    )
    .addSubcommand(sub =>
      sub.setName('kanal-ayarla')
        .setDescription('İtirafların düşeceği kanalı belirlersiniz (Sadece Yöneticiler).')
        .addChannelOption(opt =>
          opt.setName('kanal')
            .setDescription('İtiraf mesajlarının gönderileceği kanal')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
    ),

  async execute(interaction) {
    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'kanal-ayarla') {
      if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
        return interaction.reply({
          content: '❌ Bu ayarı yapabilmek için **Sunucuyu Yönet** yetkisine sahip olmalısın.',
          ephemeral: true
        });
      }

      const channel = interaction.options.getChannel('kanal');
      await guildModel.setConfessionChannel(interaction.guild.id, channel.id);

      return interaction.reply({
        content: `✅ İtiraf kanalı başarıyla <#${channel.id}> olarak ayarlandı! Artık üyeler \`/itiraf gonder\` kullandığında itiraflar bu kanala düşecek.`,
        ephemeral: true
      });
    }

    if (subcommand === 'gonder') {
      const modal = new ModalBuilder()
        .setCustomId('modal_itiraf')
        .setTitle('🤫 Gizli ve Anonim İtiraf');

      const confessionInput = new TextInputBuilder()
        .setCustomId('confession_text')
        .setLabel('İtirafınız (Kimliğiniz gizli kalacaktır)')
        .setStyle(TextInputStyle.Paragraph)
        .setPlaceholder('Buraya kimsenin bilmediği o şeyi yaz...')
        .setMinLength(10)
        .setMaxLength(1000)
        .setRequired(true);

      const actionRow = new ActionRowBuilder().addComponents(confessionInput);
      modal.addComponents(actionRow);

      await interaction.showModal(modal);
    }
  }
};
