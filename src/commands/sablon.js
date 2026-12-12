const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  MessageFlags
} = require('discord.js');
const { GuildConfig } = require('../database/models');
const { COLORS } = require('../config');
const { isGuildPremium, getGuildLimits } = require('../utils/premium');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sablon')
    .setDescription('Hazır cevap şablonlarını (Snippets) yönetir (Ücretsiz: 3, 💎 Premium: 100).')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand(sub =>
      sub.setName('ekle')
        .setDescription('Yeni bir hazır cevap şablonu kaydeder.')
        .addStringOption(opt => opt.setName('isim').setDescription('Kısa şablon adı (Örn: kurallar)').setRequired(true).setMaxLength(25))
        .addStringOption(opt => opt.setName('icerik').setDescription('Şablonun göndereceği metin').setRequired(true).setMaxLength(1500))
    )
    .addSubcommand(sub =>
      sub.setName('sil')
        .setDescription('Kayıtlı bir şablonu siler.')
        .addStringOption(opt => opt.setName('isim').setDescription('Silinecek şablon adı').setRequired(true))
    )
    .addSubcommand(sub =>
      sub.setName('liste')
        .setDescription('Kayıtlı tüm hazır cevap şablonlarını gösterir.')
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
    const limits = getGuildLimits(cfg);
    const premium = isGuildPremium(cfg);
    const snippets = cfg.snippets || [];

    if (sub === 'liste') {
      const desc = snippets.length === 0
        ? 'Henüz hazır şablon eklenmemiş. `/sablon ekle` ile ekleyebilirsiniz.'
        : snippets.map((s, i) => `**${i + 1}. \`/s ${s.name}\`** — ${s.content.slice(0, 80)}${s.content.length > 80 ? '...' : ''}`).join('\n');

      return interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(premium ? COLORS.GOLD : COLORS.PRIMARY)
            .setTitle(`⚡ Hazır Şablonlar (${snippets.length}/${limits.MAX_SNIPPETS})`)
            .setDescription(desc)
            .setFooter({ text: 'Bilet kanalında kullanmak için: /s [isim]' })
        ],
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'ekle') {
      if (snippets.length >= limits.MAX_SNIPPETS) {
        return interaction.reply({
          content: `❌ Şablon limitinize ulaştınız (**${snippets.length}/${limits.MAX_SNIPPETS}**).` +
            (!premium ? ' 100 şablona çıkarmak için **`/premium`** yükseltmesi yapabilirsiniz!' : ''),
          flags: MessageFlags.Ephemeral
        });
      }

      const name = interaction.options.getString('isim').trim().toLowerCase().replace(/\s+/g, '-');
      const content = interaction.options.getString('icerik').trim();

      if (snippets.some(s => s.name === name)) {
        return interaction.reply({ content: `❌ \`${name}\` adında bir şablon zaten mevcut.`, flags: MessageFlags.Ephemeral });
      }

      await GuildConfig.updateOne(
        { guildId: interaction.guild.id },
        { $push: { snippets: { name, content, createdBy: interaction.user.id } } }
      );

      return interaction.reply({
        content: `✅ Hazır şablon kaydedildi! Biletlerde \`/s ${name}\` ile anında gönderebilirsiniz.`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (sub === 'sil') {
      const name = interaction.options.getString('isim').trim().toLowerCase();
      const filtered = snippets.filter(s => s.name !== name);
      if (filtered.length === snippets.length) {
        return interaction.reply({ content: `❌ \`${name}\` adında bir şablon bulunamadı.`, flags: MessageFlags.Ephemeral });
      }

      await GuildConfig.updateOne({ guildId: interaction.guild.id }, { $set: { snippets: filtered } });
      return interaction.reply({ content: `🗑️ \`${name}\` şablonu silindi.`, flags: MessageFlags.Ephemeral });
    }
  }
};
