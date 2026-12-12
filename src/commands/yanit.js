const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { GuildConfig, Ticket } = require('../database/models');
const { relayStaffReply } = require('../utils/ticketManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('yanit')
    .setDescription('Açık ModMail biletindeki kullanıcıya DM üzerinden yanıt gönderir.')
    .addStringOption(opt =>
      opt.setName('mesaj')
        .setDescription('Kullanıcıya iletilecek yanıt')
        .setRequired(true)
        .setMaxLength(1800)
    )
    .addBooleanOption(opt =>
      opt.setName('anonim')
        .setDescription('Adınızı gizleyerek "Yetkili Ekibi" olarak gönderilsin mi?')
    ),

  async execute(interaction, client) {
    if (!interaction.guild) {
      return interaction.reply({ content: '❌ Bu komut sadece bilet kanallarında kullanılabilir.', flags: MessageFlags.Ephemeral });
    }

    const ticket = await Ticket.findOne({ channelId: interaction.channel.id, status: 'open' }).lean();
    if (!ticket) {
      return interaction.reply({ content: '❌ Bu kanal açık bir ModMail bilet kanalı değil.', flags: MessageFlags.Ephemeral });
    }

    const cfg = await GuildConfig.findOne({ guildId: interaction.guild.id }).lean();
    const content = interaction.options.getString('mesaj').trim();
    const anonymous = interaction.options.getBoolean('anonim') || false;

    const res = await relayStaffReply({
      client,
      ticket,
      staffUser: interaction.user,
      content,
      anonymous,
      guildConfig: cfg
    });

    if (!res.ok) {
      return interaction.reply({ content: `❌ ${res.error}`, flags: MessageFlags.Ephemeral });
    }

    return interaction.reply({ content: '✅ Yanıtınız üyeye iletildi.', flags: MessageFlags.Ephemeral });
  }
};
