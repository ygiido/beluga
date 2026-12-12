const { SlashCommandBuilder, MessageFlags } = require('discord.js');
const { GuildConfig, Ticket } = require('../database/models');
const { relayStaffReply } = require('../utils/ticketManager');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('s')
    .setDescription('Açık ModMail biletinde kayıtlı bir hazır cevap şablonunu anında gönderir.')
    .addStringOption(opt =>
      opt.setName('isim')
        .setDescription('Gönderilecek şablon adı')
        .setRequired(true)
    )
    .addBooleanOption(opt =>
      opt.setName('anonim')
        .setDescription('Yetkili adınızı gizleyerek anonim gönderilsin mi?')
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
    const name = interaction.options.getString('isim').trim().toLowerCase();
    const anonymous = interaction.options.getBoolean('anonim') || false;

    const snippet = (cfg?.snippets || []).find(s => s.name === name);
    if (!snippet) {
      return interaction.reply({
        content: `❌ \`${name}\` şablonu bulunamadı. Mevcut şablonlar için \`/sablon liste\` yazın.`,
        flags: MessageFlags.Ephemeral
      });
    }

    const res = await relayStaffReply({
      client,
      ticket,
      staffUser: interaction.user,
      content: snippet.content,
      anonymous,
      guildConfig: cfg
    });

    if (!res.ok) {
      return interaction.reply({ content: `❌ ${res.error}`, flags: MessageFlags.Ephemeral });
    }

    return interaction.reply({ content: `✅ \`${name}\` şablonu üyeye iletildi.`, flags: MessageFlags.Ephemeral });
  }
};
