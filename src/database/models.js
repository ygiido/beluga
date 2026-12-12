const { mongoose } = require('./db');

const departmentSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    emoji: { type: String, default: '📩' },
    description: { type: String, default: 'Genel destek talebi' },
    categoryId: { type: String, default: null },
    staffRoleId: { type: String, default: null }
  },
  { _id: false }
);

const snippetSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    content: { type: String, required: true },
    createdBy: { type: String, default: null }
  },
  { _id: false }
);

const guildConfigSchema = new mongoose.Schema(
  {
    guildId: { type: String, required: true, unique: true, index: true },
    enabled: { type: Boolean, default: true },
    categoryId: { type: String, default: null },
    logChannelId: { type: String, default: null },
    staffRoleId: { type: String, default: null },
    ticketCounter: { type: Number, default: 0 },

    // Premium durumu
    premiumUntil: { type: Date, default: null },

    // Premium ayarlar (branding, SLA, otomatik kapatma, CSAT)
    embedColor: { type: String, default: '#5865F2' },
    welcomeMessage: {
      type: String,
      default: 'Merhaba! Destek talebiniz yetkililerimize iletildi. En kısa sürede yanıt vereceğiz.'
    },
    closeMessage: {
      type: String,
      default: 'Destek talebiniz kapatıldı. Tekrar ihtiyacınız olursa buradan yazabilirsiniz.'
    },
    csatEnabled: { type: Boolean, default: true },
    autoCloseHours: { type: Number, default: 0 }, // 0 = kapalı (Premium)
    slaMinutes: { type: Number, default: 0 },     // 0 = kapalı (Premium)

    // Departmanlar, şablonlar ve engelli kullanıcılar
    departments: { type: [departmentSchema], default: [] },
    snippets: { type: [snippetSchema], default: [] },
    blockedUsers: { type: [String], default: [] }
  },
  { versionKey: false, timestamps: true }
);

const ticketMessageSchema = new mongoose.Schema(
  {
    authorId: { type: String, required: true },
    authorTag: { type: String, required: true },
    direction: { type: String, enum: ['user', 'staff', 'staff_anon', 'internal', 'system'], required: true },
    content: { type: String, default: '' },
    attachments: { type: [String], default: [] },
    timestamp: { type: Date, default: Date.now }
  },
  { _id: false }
);

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: { type: Number, required: true },
    guildId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    channelId: { type: String, required: true, unique: true, index: true },
    departmentName: { type: String, default: 'Genel Destek' },
    status: { type: String, enum: ['open', 'closed'], default: 'open', index: true },
    claimedBy: { type: String, default: null },
    firstStaffReplyAt: { type: Date, default: null },
    lastActivityAt: { type: Date, default: Date.now },
    slaAlerted: { type: Boolean, default: false },
    rating: { type: Number, min: 1, max: 5, default: null },
    closedBy: { type: String, default: null },
    closeReason: { type: String, default: null },
    closedAt: { type: Date, default: null },
    messages: { type: [ticketMessageSchema], default: [] }
  },
  { versionKey: false, timestamps: true }
);

const licenseKeySchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    durationDays: { type: Number, required: true },
    createdBy: { type: String, required: true },
    redeemedByGuild: { type: String, default: null },
    redeemedByUser: { type: String, default: null },
    redeemedAt: { type: Date, default: null }
  },
  { versionKey: false, timestamps: true }
);

const GuildConfig = mongoose.models.GuildConfig || mongoose.model('GuildConfig', guildConfigSchema);
const Ticket = mongoose.models.Ticket || mongoose.model('Ticket', ticketSchema);
const LicenseKey = mongoose.models.LicenseKey || mongoose.model('LicenseKey', licenseKeySchema);

module.exports = {
  GuildConfig,
  Ticket,
  LicenseKey
};
