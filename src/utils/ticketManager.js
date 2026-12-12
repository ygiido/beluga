const {
  ChannelType,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const { GuildConfig, Ticket } = require('../database/models');
const { COLORS } = require('../config');
const { isGuildPremium, getGuildColor } = require('./premium');
const { buildTranscriptAttachment } = require('./transcript');

function buildControlPanel(ticketId, claimedBy = null) {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`tm_reply_${ticketId}`)
      .setLabel('Yanıtla')
      .setEmoji('💬')
      .setStyle(ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId(`tm_anon_${ticketId}`)
      .setLabel('Anonim Yanıtla')
      .setEmoji('🕵️')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId(`tm_claim_${ticketId}`)
      .setLabel(claimedBy ? 'Sahiplenildi' : 'Sahiplen')
      .setEmoji('✋')
      .setStyle(claimedBy ? ButtonStyle.Success : ButtonStyle.Secondary)
      .setDisabled(Boolean(claimedBy)),
    new ButtonBuilder()
      .setCustomId(`tm_close_${ticketId}`)
      .setLabel('Kapat')
      .setEmoji('🔒')
      .setStyle(ButtonStyle.Danger),
    new ButtonBuilder()
      .setCustomId(`tm_block_${ticketId}`)
      .setLabel('Engelle')
      .setEmoji('🚫')
      .setStyle(ButtonStyle.Danger)
  );
}

async function openTicket({ client, guild, guildConfig, user, department, initialMessage }) {
  // Bilet numarasını atomik artır
  const updatedConfig = await GuildConfig.findOneAndUpdate(
    { guildId: guild.id },
    { $inc: { ticketCounter: 1 } },
    { returnDocument: 'after' }
  ).lean();

  const ticketNumber = updatedConfig.ticketCounter;
  const deptName = department?.name || 'Genel Destek';
  const targetCategoryId = department?.categoryId || updatedConfig.categoryId;
  const targetStaffRoleId = department?.staffRoleId || updatedConfig.staffRoleId;

  const permissionOverwrites = [
    {
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel]
    },
    {
      id: client.user.id,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ManageChannels,
        PermissionFlagsBits.EmbedLinks,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.ReadMessageHistory
      ]
    }
  ];

  if (targetStaffRoleId && guild.roles.cache.has(targetStaffRoleId)) {
    permissionOverwrites.push({
      id: targetStaffRoleId,
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks
      ]
    });
  }

  const safeSlug = user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'uye';
  const channel = await guild.channels.create({
    name: `bilet-${ticketNumber}-${safeSlug}`,
    type: ChannelType.GuildText,
    parent: targetCategoryId || undefined,
    topic: `ModMail #${ticketNumber} | Üye: ${user.username} (${user.id}) | Departman: ${deptName}`,
    permissionOverwrites
  });

  const ticket = await Ticket.create({
    ticketNumber,
    guildId: guild.id,
    userId: user.id,
    channelId: channel.id,
    departmentName: deptName,
    status: 'open',
    lastActivityAt: new Date(),
    messages: [
      {
        authorId: client.user.id,
        authorTag: client.user.username,
        direction: 'system',
        content: `Bilet #${ticketNumber} (${deptName}) açıldı.`,
        timestamp: new Date()
      }
    ]
  });

  // Kullanıcı istihbarat özetini hazırla
  const member = await guild.members.fetch(user.id).catch(() => null);
  const pastTicketsCount = await Ticket.countDocuments({ guildId: guild.id, userId: user.id });
  const createdTs = Math.floor(user.createdTimestamp / 1000);
  const accountDays = Math.floor((Date.now() - user.createdTimestamp) / (1000 * 60 * 60 * 24));
  const newAccTag = accountDays < 14 ? ' ⚠️ **(Yeni Hesap)**' : '';

  let joinInfo = 'Sunucuda değil';
  let rolesInfo = 'Yok';
  if (member) {
    const joinedTs = member.joinedTimestamp ? Math.floor(member.joinedTimestamp / 1000) : null;
    joinInfo = joinedTs ? `<t:${joinedTs}:R>` : 'Bilinmiyor';
    const roles = member.roles.cache
      .filter(r => r.id !== guild.id)
      .sort((a, b) => b.position - a.position)
      .first(8);
    if (roles.length > 0) {
      rolesInfo = roles.map(r => `<@&${r.id}>`).join(' ');
    }
  }

  const color = getGuildColor(updatedConfig);
  const infoEmbed = new EmbedBuilder()
    .setColor(color)
    .setAuthor({ name: `${user.username} • Bilet #${ticketNumber}`, iconURL: user.displayAvatarURL() })
    .setThumbnail(user.displayAvatarURL({ size: 256 }))
    .setTitle(`📬 Yeni ModMail Talebi — ${deptName}`)
    .setDescription(
      `Bu kanalda normal yazdığınız mesajlar **İç Not** olarak kalır (üyeye gitmez).\n` +
      `Üyeye cevap vermek için **` + '`/yanit`' + `**, **` + '`/s`' + `** (şablon) veya aşağıdaki butonları kullanın.`
    )
    .addFields(
      { name: '👤 Kullanıcı', value: `<@${user.id}>\nID: \`${user.id}\``, inline: true },
      { name: '📅 Hesap Kuruluş', value: `<t:${createdTs}:R>${newAccTag}`, inline: true },
      { name: '🏠 Sunucu Katılım', value: `${joinInfo}\nToplam Bilet: \`${pastTicketsCount}\``, inline: true },
      { name: '🏅 Roller', value: rolesInfo, inline: false }
    )
    .setFooter({ text: isGuildPremium(updatedConfig) ? '💎 Rıfkı Abi ModMail Premium' : 'Rıfkı Abi ModMail' })
    .setTimestamp();

  const pingContent = targetStaffRoleId ? `<@&${targetStaffRoleId}> yeni destek talebi açıldı!` : null;
  await channel.send({
    content: pingContent,
    embeds: [infoEmbed],
    components: [buildControlPanel(ticket._id.toString())]
  });

  // Kullanıcıya DM hoş geldin mesajı
  const welcomeText = isGuildPremium(updatedConfig)
    ? updatedConfig.welcomeMessage
    : 'Merhaba! Destek talebiniz yetkililerimize iletildi. En kısa sürede yanıt vereceğiz.';

  const userWelcomeEmbed = new EmbedBuilder()
    .setColor(color)
    .setAuthor({ name: guild.name, iconURL: guild.iconURL() || undefined })
    .setTitle(`📬 Bilet #${ticketNumber} Oluşturuldu (${deptName})`)
    .setDescription(welcomeText)
    .setFooter({ text: 'Buradan yazdığınız her mesaj yetkililere iletilir.' })
    .setTimestamp();

  await user.send({ embeds: [userWelcomeEmbed] }).catch(() => null);

  // İlk mesajı ilet
  if (initialMessage) {
    await relayUserMessage({
      client,
      ticket,
      message: initialMessage,
      guildConfig: updatedConfig
    });
  }

  return ticket;
}

async function relayUserMessage({ client, ticket, message, guildConfig }) {
  const channel = await client.channels.fetch(ticket.channelId).catch(() => null);
  if (!channel) {
    await Ticket.updateOne({ _id: ticket._id }, { $set: { status: 'closed', closeReason: 'Kanal silinmiş', closedAt: new Date() } });
    return false;
  }

  const content = message.content?.trim() || '';
  const attachments = [...(message.attachments?.values() || [])].map(a => a.url);
  const firstImage = [...(message.attachments?.values() || [])].find(a => a.contentType?.startsWith('image/'));

  const embed = new EmbedBuilder()
    .setColor(getGuildColor(guildConfig))
    .setAuthor({
      name: `${message.author.username} (Üye)`,
      iconURL: message.author.displayAvatarURL()
    })
    .setDescription(content || '*[Sadece dosya/görsel gönderdi]*')
    .setTimestamp();

  if (attachments.length > 0) {
    embed.addFields({
      name: `📎 Ekler (${attachments.length})`,
      value: attachments.map((u, i) => `[Dosya ${i + 1}](${u})`).join(' • ').slice(0, 1024)
    });
  }
  if (firstImage) {
    embed.setImage(firstImage.url);
  }

  await channel.send({ embeds: [embed] });

  await Ticket.updateOne(
    { _id: ticket._id },
    {
      $set: { lastActivityAt: new Date() },
      $push: {
        messages: {
          authorId: message.author.id,
          authorTag: message.author.username,
          direction: 'user',
          content,
          attachments,
          timestamp: new Date()
        }
      }
    }
  );

  await message.react('✅').catch(() => null);
  return true;
}

async function relayStaffReply({ client, ticket, staffUser, content, anonymous = false, guildConfig }) {
  const recipient = await client.users.fetch(ticket.userId).catch(() => null);
  if (!recipient) {
    return { ok: false, error: 'Kullanıcı Discord üzerinde bulunamadı.' };
  }

  const guild = client.guilds.cache.get(ticket.guildId);
  const color = getGuildColor(guildConfig);

  const dmEmbed = new EmbedBuilder()
    .setColor(anonymous ? COLORS.WARNING : COLORS.SUCCESS)
    .setAuthor({
      name: anonymous ? `${guild?.name || 'Sunucu'} • Yetkili Ekibi` : `${staffUser.username} (${guild?.name || 'Yetkili'})`,
      iconURL: anonymous ? (guild?.iconURL() || client.user.displayAvatarURL()) : staffUser.displayAvatarURL()
    })
    .setDescription(content)
    .setFooter({ text: `Bilet #${ticket.ticketNumber}` })
    .setTimestamp();

  try {
    await recipient.send({ embeds: [dmEmbed] });
  } catch {
    return { ok: false, error: 'Kullanıcının DM\'leri kapalı olduğu için mesaj iletilemedi.' };
  }

  const channel = await client.channels.fetch(ticket.channelId).catch(() => null);
  if (channel) {
    const mirrorEmbed = new EmbedBuilder()
      .setColor(anonymous ? COLORS.WARNING : COLORS.SUCCESS)
      .setAuthor({
        name: anonymous ? `${staffUser.username} (Anonim Gönderildi)` : `${staffUser.username} (Gönderildi)`,
        iconURL: staffUser.displayAvatarURL()
      })
      .setDescription(content)
      .setFooter({ text: '✅ Üyeye DM ile iletildi' })
      .setTimestamp();
    await channel.send({ embeds: [mirrorEmbed] }).catch(() => null);
  }

  const updateFields = { lastActivityAt: new Date() };
  if (!ticket.firstStaffReplyAt) {
    updateFields.firstStaffReplyAt = new Date();
  }
  if (!ticket.claimedBy) {
    updateFields.claimedBy = staffUser.id;
  }

  await Ticket.updateOne(
    { _id: ticket._id },
    {
      $set: updateFields,
      $push: {
        messages: {
          authorId: staffUser.id,
          authorTag: staffUser.username,
          direction: anonymous ? 'staff_anon' : 'staff',
          content,
          attachments: [],
          timestamp: new Date()
        }
      }
    }
  );

  return { ok: true };
}

async function closeTicket({ client, ticket, guildConfig, closedByUser, reason = 'Çözüldü' }) {
  const closedAt = new Date();
  const updatedTicket = await Ticket.findOneAndUpdate(
    { _id: ticket._id, status: 'open' },
    {
      $set: {
        status: 'closed',
        closedBy: closedByUser?.id || client.user.id,
        closeReason: reason,
        closedAt
      },
      $push: {
        messages: {
          authorId: closedByUser?.id || client.user.id,
          authorTag: closedByUser?.username || 'Sistem',
          direction: 'system',
          content: `Bilet kapatıldı. Sebep: ${reason}`,
          timestamp: closedAt
        }
      }
    },
    { returnDocument: 'after' }
  ).lean();

  if (!updatedTicket) return false;

  const guild = client.guilds.cache.get(ticket.guildId);
  const guildName = guild?.name || ticket.guildId;
  const premium = isGuildPremium(guildConfig);

  // 1. HTML Transkript oluştur ve Log kanalına gönder
  if (guildConfig?.logChannelId) {
    const logChannel = await client.channels.fetch(guildConfig.logChannelId).catch(() => null);
    if (logChannel) {
      const attachment = buildTranscriptAttachment(updatedTicket, guildName);
      const logEmbed = new EmbedBuilder()
        .setColor(COLORS.DANGER)
        .setTitle(`🔒 ModMail Bilet #${updatedTicket.ticketNumber} Kapatıldı`)
        .addFields(
          { name: '👤 Kullanıcı', value: `<@${updatedTicket.userId}> (\`${updatedTicket.userId}\`)`, inline: true },
          { name: '📂 Departman', value: updatedTicket.departmentName, inline: true },
          { name: '🛡️ Kapatan', value: closedByUser ? `<@${closedByUser.id}>` : 'Sistem (Otomatik)', inline: true },
          { name: '✋ Sahiplenen', value: updatedTicket.claimedBy ? `<@${updatedTicket.claimedBy}>` : 'Yok', inline: true },
          { name: '💬 Mesaj Sayısı', value: `\`${updatedTicket.messages.length}\``, inline: true },
          { name: '📝 Sebep', value: reason, inline: false }
        )
        .setTimestamp(closedAt);

      await logChannel.send({ embeds: [logEmbed], files: [attachment] }).catch(() => null);
    }
  }

  // 2. Kullanıcıya kapanış DM'i (+ Premium ise 5 yıldızlı CSAT memnuniyet anketi)
  const recipient = await client.users.fetch(updatedTicket.userId).catch(() => null);
  if (recipient) {
    const closeText = premium
      ? guildConfig.closeMessage
      : 'Destek talebiniz kapatıldı. Tekrar ihtiyacınız olursa buradan yazabilirsiniz.';

    const closeEmbed = new EmbedBuilder()
      .setColor(COLORS.DANGER)
      .setAuthor({ name: guildName, iconURL: guild?.iconURL() || undefined })
      .setTitle(`🔒 Bilet #${updatedTicket.ticketNumber} Kapatıldı`)
      .setDescription(`${closeText}\n\n**Sebep:** ${reason}`)
      .setTimestamp(closedAt);

    const dmPayload = { embeds: [closeEmbed] };

    if (premium && guildConfig.csatEnabled) {
      closeEmbed.addFields({
        name: '⭐ Destek Deneyiminizi Puanlayın',
        value: 'Aşağıdaki yıldızlardan birine tıklayarak aldığınız desteği değerlendirebilirsiniz:'
      });
      const csatRow = new ActionRowBuilder().addComponents(
        [1, 2, 3, 4, 5].map(star =>
          new ButtonBuilder()
            .setCustomId(`csat_${updatedTicket._id.toString()}_${star}`)
            .setLabel(`${star} ⭐`)
            .setStyle(star >= 4 ? ButtonStyle.Success : star === 3 ? ButtonStyle.Secondary : ButtonStyle.Danger)
        )
      );
      dmPayload.components = [csatRow];
    }

    await recipient.send(dmPayload).catch(() => null);
  }

  // 3. Bilet kanalını 3 saniye sonra sil
  const channel = await client.channels.fetch(updatedTicket.channelId).catch(() => null);
  if (channel) {
    await channel.send('🔒 Bu bilet kapatıldı. HTML transkript log kanalına arşivlendi; kanal 3 saniye içinde silinecek...').catch(() => null);
    setTimeout(() => {
      channel.delete(`ModMail #${updatedTicket.ticketNumber} kapatıldı`).catch(() => null);
    }, 3000);
  }

  return true;
}

// Premium SLA & Otomatik Kapatma Arka Plan Kontrolü (Her 5 dakikada bir)
async function runBackgroundChecks(client) {
  try {
    const openTickets = await Ticket.find({ status: 'open' }).lean();
    if (openTickets.length === 0) return;

    const guildIds = [...new Set(openTickets.map(t => t.guildId))];
    const configs = await GuildConfig.find({ guildId: { $in: guildIds } }).lean();
    const configMap = new Map(configs.map(c => [c.guildId, c]));
    const now = Date.now();

    for (const ticket of openTickets) {
      const cfg = configMap.get(ticket.guildId);
      if (!cfg || !isGuildPremium(cfg)) continue;

      // 1. SLA Alarmı (ilk yetkili yanıtı gecikirse)
      if (cfg.slaMinutes > 0 && !ticket.firstStaffReplyAt && !ticket.slaAlerted) {
        const createdMs = new Date(ticket.createdAt).getTime();
        if (now - createdMs >= cfg.slaMinutes * 60 * 1000) {
          const ch = await client.channels.fetch(ticket.channelId).catch(() => null);
          if (ch) {
            const rolePing = cfg.staffRoleId ? `<@&${cfg.staffRoleId}>` : '';
            await ch.send(
              `🚨 **SLA Uyarısı!** ${rolePing} Bilet **#${ticket.ticketNumber}** \`${cfg.slaMinutes}\` dakikadır ilk yetkili yanıtını bekliyor!`
            ).catch(() => null);
          }
          await Ticket.updateOne({ _id: ticket._id }, { $set: { slaAlerted: true } });
        }
      }

      // 2. Otomatik Kapatma (hareketsizlik süresi dolarsa)
      if (cfg.autoCloseHours > 0) {
        const lastMs = new Date(ticket.lastActivityAt || ticket.createdAt).getTime();
        if (now - lastMs >= cfg.autoCloseHours * 60 * 60 * 1000) {
          await closeTicket({
            client,
            ticket,
            guildConfig: cfg,
            closedByUser: null,
            reason: `Otomatik kapatma (${cfg.autoCloseHours} saat hareketsizlik)`
          });
        }
      }
    }
  } catch (err) {
    console.error('⚠️ [Background Worker Hatası]:', err.message);
  }
}

module.exports = {
  buildControlPanel,
  openTicket,
  relayUserMessage,
  relayStaffReply,
  closeTicket,
  runBackgroundChecks
};
