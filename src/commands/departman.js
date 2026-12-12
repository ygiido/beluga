const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const { GuildConfig } = require('../database/models');
const { COLORS, LIMITS } = require('../config');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('departman')
    .setDescription(`ModMail destek departmanlarını yönetir (En fazla ${LIMITS.MAX_DEPARTMENTS} departman).`)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand(sub =>
      sub.setName('ekle')
        .setDescription('Yeni bir destek departmanı ekler.')
        .addStringOption(opt => opt.setName('isim').setDescription('Departman adı (Örn: Teknik Destek)').setRequired(true).setMaxLength(40))
        .addStringOption(opt => opt.setName('aciklama').setDescription('Kısa açıklama').setRequired(true).setMaxLength(90))
        .addStringOption(opt => opt.setName('emoji').setDescription('Emoji (Örn: 🛠️)'))
        .addRoleOption(opt => opt.setName('yetkili-rol').setDescription('Bu departmana özel yetkili rolü (opsiyonel)'))
        .addChannelOption(opt =>
          opt.setName('kategori')
            .setDescription('Bu departmana özel kategori (opsiyonel)')
            .addChannelTypes(ChannelType.GuildCategory)
        )
    )
    .addSubcommand(sub =>
      sub.setName('sil')
        .setDescription('Mevcut bir departmanı siler.')
        .addStringOption(opt => opt.setName('isim').setDescription('Silinecek departman adı').setRequired(true))
    )
    .addSubcommand(sub =>
      sub.setName('liste')
        .setDescription('Sunucudaki tüm departmanları listeler.')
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
    const depts = cfg.departments || [];

    if (sub === 'liste') {
      const desc = depts.length === 0
        ? 'Henüz özel departman eklenmemiş (varsayılan **Genel Destek** aktif).'
        : depts.map((d, i) =>
            `**${i + 1}.** ${d.emoji} **${d.name}** — ${d.description}` +
            (d.staffRoleId ? ` • Rol: <@&${d.staffRoleId}>` : '') +
            (d.categoryId ? ` • Kategori: <#${d.categoryId}>` : '')
          ).join('\n');

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(COLORS.PRIMARY)
            .setTitle(`📂 Departmanlar (${depts.length}/${LIMITS.MAX_DEPARTMENTS})`)
            .setDescription(desc)
        ],
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'ekle') {
      if (depts.length >= LIMITS.MAX_DEPARTMENTS) {
        return interaction.reply({
          content: `❌ En fazla **${LIMITS.MAX_DEPARTMENTS}** departman ekleyebilirsiniz. Yeni eklemek için önce birini \`/departman sil\` ile kaldırın.`,
          flags: MessageFlags.Ephemeral
        });
      }

      const name = interaction.options.getString('isim').trim();
      const description = interaction.options.getString('aciklama').trim();
      const emoji = interaction.options.getString('emoji')?.trim() || '📩';
      const staffRole = interaction.options.getRole('yetkili-rol');
      const category = interaction.options.getChannel('kategori');

      if (depts.some(d => d.name.toLowerCase() === name.toLowerCase())) {
        return interaction.reply({ content: '❌ Bu isimde bir departman zaten var.', flags: MessageFlags.Ephemeral });
      }

      const id = `dept_${Date.now().toString(36)}`;
      await GuildConfig.updateOne(
        { guildId: interaction.guild.id },
        {
          $push: {
            departments: {
              id,
              name,
              emoji,
              description,
              staffRoleId: staffRole?.id || null,
              categoryId: category?.id || null
            }
          }
        }
      );

      return interaction.reply({
        content: `✅ ${emoji} **${name}** departmanı eklendi! (${depts.length + 1}/${LIMITS.MAX_DEPARTMENTS})`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'sil') {
      const name = interaction.options.getString('isim').trim();
      const filtered = depts.filter(d => d.name.toLowerCase() !== name.toLowerCase());
      if (filtered.length === depts.length) {
        return interaction.reply({ content: `❌ **${name}** adında bir departman bulunamadı.`, flags: MessageFlags.Ephemeral });
      }

      await GuildConfig.updateOne({ guildId: interaction.guild.id }, { $set: { departments: filtered } });
      return interaction.reply({ content: `🗑️ **${name}** departmanı silindi.`, flags: MessageFlags.Ephemeral });
    }
  }
};
