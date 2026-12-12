module.exports = {
  BOT_OWNER_ID: process.env.BOT_OWNER_ID || '810509659559165992',
  PRESENCE_TEXT: 'made by ygiido',
  COLORS: {
    PRIMARY: 0x5865F2,
    SUCCESS: 0x57F287,
    WARNING: 0xFEE75C,
    DANGER: 0xED4245,
    GOLD: 0xF1C40F,
    DARK: 0x2B2D31
  },
  LIMITS: {
    FREE: {
      MAX_DEPARTMENTS: 1,
      MAX_SNIPPETS: 3
    },
    PREMIUM: {
      MAX_DEPARTMENTS: 20,
      MAX_SNIPPETS: 100
    }
  }
};
