const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { GuildConfig, Ticket } = require('../database/models');
const { closeTicket } = require('../utils/ticketManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kapat')
    .setDescription('Açık ModMail biletini kapatır, HTML transkripti log kanalına arşivler.')
    .addStringOption(opt =>
      opt.setName('sebep')
        .setDescription('Kapatılma sebebi (opsiyonel)')
        .setMaxLength(200)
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
    const reason = interaction.options.getString('sebep')?.trim() || 'Çözüldü';

    await interaction.reply({ content: '🔒 Bilet kapatılıyor ve HTML transkript oluşturuluyor...', flags: MessageFlags.Ephemeral });
    await closeTicket({
      client,
      ticket,
      guildConfig: cfg,
      closedByUser: interaction.user,
      reason
    });
  }
};
