const crypto = require('crypto');
const { LIMITS, COLORS } = require('../config');

function isGuildPremium(guildConfig) {
  if (!guildConfig || !guildConfig.premiumUntil) return false;
  return new Date(guildConfig.premiumUntil).getTime() > Date.now();
}

function getGuildLimits(guildConfig) {
  return isGuildPremium(guildConfig) ? LIMITS.PREMIUM : LIMITS.FREE;
}

function getGuildColor(guildConfig) {
  if (isGuildPremium(guildConfig) && guildConfig.embedColor && /^#?[0-9A-Fa-f]{6}$/.test(guildConfig.embedColor)) {
    return parseInt(guildConfig.embedColor.replace('#', ''), 16);
  }
  return COLORS.PRIMARY;
}

function generateLicenseCode() {
  const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const part2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const part3 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `RFK-${part1}-${part2}-${part3}`;
}

module.exports = {
  isGuildPremium,
  getGuildLimits,
  getGuildColor,
  generateLicenseCode
};
