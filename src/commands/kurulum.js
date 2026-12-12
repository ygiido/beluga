const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const { GuildConfig } = require('../database/models');
const { COLORS } = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kurulum')
    .setDescription('Sunucunuzda Rıfkı Abi ModMail sistemini tek komutla kurar veya günceller.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addRoleOption(opt =>
      opt.setName('yetkili-rol')
        .setDescription('Biletleri görebilecek ve yanıtlayabilecek yetkili rolü')
        .setRequired(true)
    )
    .addChannelOption(opt =>
      opt.setName('kategori')
        .setDescription('Bilet kanallarının açılacağı kategori (boş bırakırsanız otomatik oluşturulur)')
        .addChannelTypes(ChannelType.GuildCategory)
        .setRequired(false)
    )
    .addChannelOption(opt =>
      opt.setName('log-kanali')
        .setDescription('HTML transkript ve bilet loglarının düşeceği kanal (boş bırakırsanız otomatik oluşturulur)')
        .addChannelTypes(ChannelType.GuildText)
        .setRequired(false)
    ),

  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: '❌ Bu komut sadece sunucularda kullanılabilir.', flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const staffRole = interaction.options.getRole('yetkili-rol');
    let category = interaction.options.getChannel('kategori');
    let logChannel = interaction.options.getChannel('log-kanali');

    if (!category) {
      category = await interaction.guild.channels.create({
        name: '📬 MODMAIL BİLETLER',
        type: ChannelType.GuildCategory
      });
    }

    if (!logChannel) {
      logChannel = await interaction.guild.channels.create({
        name: 'modmail-log',
        type: ChannelType.GuildText,
        parent: category.id,
        permissionOverwrites: [
          {
            id: interaction.guild.roles.everyone.id,
            deny: [PermissionFlagsBits.ViewChannel]
          },
          {
            id: staffRole.id,
            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory]
          },
          {
            id: interaction.client.user.id,
            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles]
          }
        ]
      });
    }

    await GuildConfig.findOneAndUpdate(
      { guildId: interaction.guild.id },
      {
        $set: {
          guildId: interaction.guild.id,
          enabled: true,
          categoryId: category.id,
          logChannelId: logChannel.id,
          staffRoleId: staffRole.id
        }
      },
      { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
    );

    const embed = new EmbedBuilder()
      .setColor(COLORS.SUCCESS)
      .setTitle('✅ Rıfkı Abi ModMail Başarıyla Kuruldu!')
      .setDescription(
        'Artık sunucunuzdaki üyeler **Rıfkı Abi**\'ye DM attığında bilet kanalları otomatik olarak açılacak.'
      )
      .addFields(
        { name: '📂 Bilet Kategorisi', value: `<#${category.id}>`, inline: true },
        { name: '🛡️ Yetkili Rolü', value: `<@&${staffRole.id}>`, inline: true },
        { name: '📜 Log & Transkript', value: `<#${logChannel.id}>`, inline: true }
      )
      .setFooter({ text: 'Departmanlar için /departman • Hazır cevaplar için /sablon • Premium için /premium' })
      .setTimestamp();

    await interaction.editReply({ embeds: [embed] });
  }
};
