const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const BADGE_NAMES = {
  Staff: 'Discord Staff',
  Partner: 'Discord Partner',
  Hypesquad: 'HypeSquad Events',
  BugHunterLevel1: 'Bug Hunter (Lv.1)',
  BugHunterLevel2: 'Bug Hunter (Lv.2)',
  HypeSquadOnlineHouse1: 'HypeSquad Bravery',
  HypeSquadOnlineHouse2: 'HypeSquad Brilliance',
  HypeSquadOnlineHouse3: 'HypeSquad Balance',
  PremiumEarlySupporter: 'Early Supporter',
  VerifiedDeveloper: 'Early Verified Bot Dev',
  CertifiedModerator: 'Moderator Programs Alumni',
  ActiveDeveloper: 'Active Developer'
};

function formatDaysAgo(date) {
  const days = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (days < 1) return 'Bugün (<1 gün)';
  if (days < 30) return `${days} gün`;
  const months = Math.floor(days / 30);
  if (days < 365) return `${months} ay (${days} gün)`;
  const years = (days / 365).toFixed(1);
  return `${years} yıl (${days} gün)`;
}

async function buildUserDossier({ client, guildId, dmMessage, pingContext, isBlocked }) {
  // Banner ve güncel profil bilgisi için kullanıcıyı force fetch et
  const user = await client.users.fetch(dmMessage.author.id, { force: true }).catch(() => dmMessage.author);

  // MARTIANS sunucusundaki üye bilgisini çek
  let member = null;
  const guild = client.guilds.cache.get(guildId) || (await client.guilds.fetch(guildId).catch(() => null));
  if (guild) {
    member = await guild.members.fetch(user.id).catch(() => null);
  }

  const avatarUrl = user.displayAvatarURL({ size: 1024, extension: 'png', forceStatic: false });
  const guildAvatarUrl = member?.avatar
    ? member.displayAvatarURL({ size: 1024, extension: 'png', forceStatic: false })
    : null;
  const bannerUrl = user.bannerURL({ size: 1024, extension: 'png', forceStatic: false });

  const createdTs = Math.floor(user.createdTimestamp / 1000);
  const accountDays = Math.floor((Date.now() - user.createdTimestamp) / (1000 * 60 * 60 * 24));
  const newAccountWarning = accountDays < 14 ? ' ⚠️ **(YENİ HESAP)**' : '';

  // Rozetler
  const rawBadges = user.flags ? user.flags.toArray() : [];
  const badgesText =
    rawBadges.length > 0
      ? rawBadges.map(b => BADGE_NAMES[b] || b).join(', ')
      : 'Yok';

  // Sunucu bilgileri
  let serverHistoryText = '❌ MARTIANS sunucusunda değil';
  let rolesText = 'Yok';
  let statusExtras = [];

  if (member) {
    const joinedTs = member.joinedTimestamp ? Math.floor(member.joinedTimestamp / 1000) : null;
    serverHistoryText = joinedTs
      ? `<t:${joinedTs}:F>\n*(<t:${joinedTs}:R> — ${formatDaysAgo(member.joinedAt)})*`
      : 'Bilinmiyor';

    const roles = member.roles.cache
      .filter(r => r.id !== guild.id)
      .sort((a, b) => b.position - a.position);

    if (roles.size > 0) {
      const roleMentions = roles.map(r => `<@&${r.id}>`);
      let joined = roleMentions.join(' ');
      if (joined.length > 900) {
        joined = joined.slice(0, 880) + `... (+${roles.size} rol)`;
      }
      rolesText = `**En Yüksek:** <@&${member.roles.highest.id}>\n**Tümü (${roles.size}):** ${joined}`;
    }

    if (member.premiumSince) {
      const boostTs = Math.floor(member.premiumSinceTimestamp / 1000);
      statusExtras.push(`🚀 **Booster:** <t:${boostTs}:R> beri`);
    }
    if (member.voice?.channel) {
      statusExtras.push(`🔊 **Ses Kanalı:** <#${member.voice.channel.id}> (${member.voice.channel.name})`);
    }
    if (member.isCommunicationDisabled()) {
      const untilTs = Math.floor(member.communicationDisabledUntilTimestamp / 1000);
      statusExtras.push(`🔇 **Zaman Aşımı (Timeout):** <t:${untilTs}:R> bitiyor`);
    }
  }

  // Görsel linkleri
  const mediaLinks = [`[Profil Fotoğrafı](${avatarUrl})`];
  if (guildAvatarUrl) mediaLinks.push(`[Sunucu Avatarı](${guildAvatarUrl})`);
  if (bannerUrl) mediaLinks.push(`[Banner](${bannerUrl})`);

  // DM mesajı ve ekler
  const dmText = dmMessage.content?.trim() ? dmMessage.content.trim() : '*[Sadece dosya/görsel gönderdi]*';
  const dmAttachments = [...dmMessage.attachments.values()];
  const firstImageAttachment = dmAttachments.find(a => a.contentType?.startsWith('image/'));

  const embed = new EmbedBuilder()
    .setColor(user.accentColor || 0x5865F2)
    .setAuthor({
      name: `📩 Yeni Mesaj • ${user.username}`,
      iconURL: avatarUrl
    })
    .setThumbnail(avatarUrl)
    .setTitle('🕵️‍♂️ Kullanıcı İstihbarat & İletişim Dosyası')
    .addFields(
      {
        name: '👤 Kimlik Bilgileri',
        value: [
          `**Etiket:** <@${user.id}>`,
          `**Kullanıcı Adı:** \`${user.username}\``,
          `**Görünen Ad:** \`${user.globalName || 'Yok'}\``,
          `**Sunucu Takma Adı:** \`${member?.nickname || 'Yok'}\``,
          `**Discord ID:** \`${user.id}\``
        ].join('\n'),
        inline: false
      },
      {
        name: '📅 Hesap Kuruluş Tarihi',
        value: `<t:${createdTs}:F>\n*(<t:${createdTs}:R> — ${formatDaysAgo(user.createdAt)})${newAccountWarning}*`,
        inline: true
      },
      {
        name: '🏠 MARTIANS Katılımı',
        value: serverHistoryText,
        inline: true
      },
      {
        name: '🏅 Sunucu Rolleri',
        value: rolesText,
        inline: false
      },
      {
        name: '🔎 Rozetler & Anlık Durum',
        value: [
          `**Rozetler:** ${badgesText}`,
          `**Görseller:** ${mediaLinks.join(' • ')}`,
          ...statusExtras
        ].join('\n'),
        inline: false
      }
    )
    .setFooter({ text: `Rıfkı Abi Sekreterlik • ID: ${user.id}` })
    .setTimestamp(dmMessage.createdAt);

  // Eğer sunucuda ygiido'yu etiketleyip mesajı silindikten sonra geldiyse o bilgiyi de ekle
  if (pingContext) {
    const pingTs = Math.floor(new Date(pingContext.createdAt).getTime() / 1000);
    let pingValue = `**Kanal:** <#${pingContext.channelId}> (\`#${pingContext.channelName}\`) • <t:${pingTs}:R>\n**Silinen Mesaj:** ${
      pingContext.content ? `>>> ${pingContext.content.slice(0, 500)}` : '*[Metin yok]*'
    }`;
    if (pingContext.attachments?.length) {
      pingValue += `\n**Ekler:** ${pingContext.attachments.map((u, i) => `[Dosya ${i + 1}](${u})`).join(' • ')}`;
    }
    embed.addFields({
      name: '🚨 Sunucuda Silinen Etiket Mesajı',
      value: pingValue.slice(0, 1024),
      inline: false
    });
  }

  // Kullanıcının DM üzerinden ilettiği asıl mesaj
  embed.addFields({
    name: '💬 İletilen Mesaj',
    value: `>>> ${dmText.slice(0, 1000)}`,
    inline: false
  });

  if (dmAttachments.length > 0) {
    embed.addFields({
      name: `📎 Gönderilen Ekler (${dmAttachments.length})`,
      value: dmAttachments
        .map((a, idx) => `${idx + 1}. [${a.name || 'dosya'}](${a.url}) (\`${Math.round((a.size || 0) / 1024)} KB\`)`)
        .join('\n')
        .slice(0, 1024),
      inline: false
    });
  }

  // İlk gönderilen fotoğrafı veya banner'ı önizleme olarak göster
  if (firstImageAttachment) {
    embed.setImage(firstImageAttachment.url);
  } else if (bannerUrl) {
    embed.setImage(bannerUrl);
  }

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`reply_dm_${user.id}`)
      .setLabel('💬 Yanıtla')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(isBlocked ? `unblock_dm_${user.id}` : `block_dm_${user.id}`)
      .setLabel(isBlocked ? '🔓 Engeli Kaldır' : '🚫 Engelle')
      .setStyle(isBlocked ? ButtonStyle.Success : ButtonStyle.Danger)
  );

  return { embeds: [embed], components: [row] };
}

module.exports = {
  buildUserDossier
};
