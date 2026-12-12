const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const { GuildConfig } = require('../database/models');
const { COLORS } = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('engel')
    .setDescription('Sunucunuzun ModMail sisteminden kullanıcı engelleme/kaldırma işlemleri.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand(sub =>
      sub.setName('ekle')
        .setDescription('Bir kullanıcıyı ModMail kullanmaktan engeller.')
        .addUserOption(opt => opt.setName('kullanici').setDescription('Engellenecek kullanıcı').setRequired(true))
    )
    .addSubcommand(sub =>
      sub.setName('kaldir')
        .setDescription('Bir kullanıcının ModMail engelini kaldırır.')
        .addUserOption(opt => opt.setName('kullanici').setDescription('Engeli kaldırılacak kullanıcı').setRequired(true))
    )
    .addSubcommand(sub =>
      sub.setName('liste')
        .setDescription('ModMail engelli kullanıcıları listeler.')
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: '❌ Bu komut sadece sunucularda kullanılabilir.', flags: MessageFlags.Ephemeral });
    }

    const cfg = await GuildConfig.findOne({ guildId: interaction.guild.id }).lean();
    if (!cfg) {
      return interaction.reply({ content: '❌ Önce `/kurulum` yapmalısınız.', flags: MessageFlags.Ephemeral });
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'ekle') {
      const target = interaction.options.getUser('kullanici');
      await GuildConfig.updateOne(
        { guildId: interaction.guild.id },
        { $addToSet: { blockedUsers: target.id } }
      );
      return interaction.reply({
        content: `🚫 <@${target.id}> (\`${target.id}\`) ModMail sisteminden engellendi.`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'kaldir') {
      const target = interaction.options.getUser('kullanici');
      await GuildConfig.updateOne(
        { guildId: interaction.guild.id },
        { $pull: { blockedUsers: target.id } }
      );
      return interaction.reply({
        content: `🔓 <@${target.id}> (\`${target.id}\`) kullanıcısının engeli kaldırıldı.`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'liste') {
      const blocked = cfg.blockedUsers || [];
      const desc = blocked.length === 0
        ? 'Engelli kullanıcı bulunmuyor.'
        : blocked.map((id, i) => `**${i + 1}.** <@${id}> (\`${id}\`)`).join('\n');

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.DANGER)
            .setTitle(`🚫 ModMail Engelli Listesi (${blocked.length})`)
            .setDescription(desc.slice(0, 4000))
        ],
        flags: MessageFlags.Ephemeral
      });
    }
  }
};
