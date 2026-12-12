const { AttachmentBuilder } = require('discord.js');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildTranscriptAttachment(ticket, guildName) {
  const directionMeta = {
    user: { label: 'ÜYE (DM)', color: '#5865F2', bg: '#202436' },
    staff: { label: 'YETKİLİ', color: '#57F287', bg: '#1E2D24' },
    staff_anon: { label: 'YETKİLİ (ANONİM)', color: '#FEE75C', bg: '#2E2B1E' },
    internal: { label: 'İÇ NOT (GİZLİ)', color: '#EB459E', bg: '#2E1E28' },
    system: { label: 'SİSTEM', color: '#99AAB5', bg: '#232428' }
  };

  const rowsHtml = (ticket.messages || [])
    .map(m => {
      const meta = directionMeta[m.direction] || directionMeta.system;
      const time = new Date(m.timestamp).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
      const attHtml = (m.attachments || [])
        .map((url, idx) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener">📎 Ek Dosya ${idx + 1}</a>`)
        .join(' &nbsp; ');

      return `
        <div class="msg" style="border-left: 4px solid ${meta.color}; background: ${meta.bg};">
          <div class="meta">
            <span class="badge" style="background: ${meta.color};">${meta.label}</span>
            <strong>${escapeHtml(m.authorTag)}</strong>
            <span class="uid">(${escapeHtml(m.authorId)})</span>
            <span class="time">${escapeHtml(time)}</span>
          </div>
          <div class="content">${escapeHtml(m.content || '[Ek / Medya]').replace(/\n/g, '<br>')}</div>
          ${attHtml ? `<div class="att">${attHtml}</div>` : ''}
        </div>
      `;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>ModMail Transkript #${ticket.ticketNumber} — ${escapeHtml(guildName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: #1E1F22; color: #F2F3F5; margin: 0; padding: 24px; }
    .wrap { max-width: 860px; margin: 0 auto; }
    .header { background: #2B2D31; padding: 20px; border-radius: 10px; margin-bottom: 18px; border: 1px solid #383A40; }
    .header h1 { margin: 0 0 8px 0; font-size: 20px; }
    .header p { margin: 4px 0; color: #B5BAC1; font-size: 13px; }
    .msg { padding: 12px 14px; border-radius: 8px; margin-bottom: 10px; }
    .meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 13px; margin-bottom: 6px; }
    .badge { color: #111; font-weight: 700; font-size: 10px; padding: 2px 6px; border-radius: 4px; }
    .uid, .time { color: #949BA4; font-size: 12px; }
    .time { margin-left: auto; }
    .content { font-size: 14px; line-height: 1.5; word-break: break-word; }
    .att { margin-top: 8px; font-size: 13px; }
    .att a { color: #00A8FC; text-decoration: none; }
    .footer { text-align: center; color: #949BA4; font-size: 12px; margin-top: 24px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <h1>📬 Rıfkı Abi ModMail Transkripti — Bilet #${ticket.ticketNumber}</h1>
      <p><strong>Sunucu:</strong> ${escapeHtml(guildName)} (${escapeHtml(ticket.guildId)})</p>
      <p><strong>Kullanıcı ID:</strong> ${escapeHtml(ticket.userId)} &nbsp;|&nbsp; <strong>Departman:</strong> ${escapeHtml(ticket.departmentName)}</p>
      <p><strong>Kapatılma Sebebi:</strong> ${escapeHtml(ticket.closeReason || 'Belirtilmedi')} &nbsp;|&nbsp; <strong>Memnuniyet:</strong> ${ticket.rating ? `${ticket.rating}/5 ⭐` : 'Değerlendirilmedi'}</p>
    </div>
    ${rowsHtml || '<p style="color:#949BA4;">Kayıtlı mesaj bulunamadı.</p>'}
    <div class="footer">Rıfkı Abi ModMail • Otomatik HTML Transkript Arşivi</div>
  </div>
</body>
</html>`;

  return new AttachmentBuilder(Buffer.from(html, 'utf8'), {
    name: `modmail-bilet-${ticket.ticketNumber}.html`
  });
}

module.exports = {
  buildTranscriptAttachment
};
