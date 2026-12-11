const { EmbedBuilder } = require('discord.js');

const COLORS = {
  PRIMARY: 0x5865F2,  // Discord Blurple
  SUCCESS: 0x57F287,  // Canlı Yeşil
  WARNING: 0xFEE75C,  // Canlı Sarı
  ERROR: 0xED4245,    // Canlı Kırmızı
  GOLD: 0xFFD700,     // Altın Sarısı
  PURPLE: 0x9B59B6,   // Mor
  PINK: 0xEB459E      // Pembe
};

const COIN = '🪙';

function createSuccessEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.SUCCESS)
    .setTitle(`✅ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

function createErrorEmbed(description) {
  return new EmbedBuilder()
    .setColor(COLORS.ERROR)
    .setTitle('❌ Hata')
    .setDescription(description)
    .setTimestamp();
}

function createProgressBar(current, max, size = 10) {
  const percentage = Math.min(Math.max(current / max, 0), 1);
  const progress = Math.round(size * percentage);
  const emptyProgress = size - progress;

  const progressText = '▰'.repeat(progress);
  const emptyProgressText = '▱'.repeat(emptyProgress);
  const percentageText = Math.round(percentage * 100);

  return `\`[${progressText}${emptyProgressText}]\` **%${percentageText}**`;
}

function formatNumber(num) {
  return new Intl.NumberFormat('tr-TR').format(num);
}

module.exports = {
  COLORS,
  COIN,
  createSuccessEmbed,
  createErrorEmbed,
  createProgressBar,
  formatNumber
};
