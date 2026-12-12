const { Events, EmbedBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { COLORS } = require('../config');

module.exports = {
  name: Events.GuildCreate,
  async execute(guild, client) {
    console.log(`➕ [GuildCreate] Yeni sunucuya eklendi: ${guild.name} (${guild.id}) — Toplam: ${client.guilds.cache.size}`);

    try {
      const me = guild.members.me || (await guild.members.fetchMe().catch(() => null));
      if (!me) return;

      const canSend = ch =>
        ch &&
        ch.type === ChannelType.GuildText &&
        ch.permissionsFor(me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks]);

      const targetChannel = canSend(guild.systemChannel)
        ? guild.systemChannel
        : guild.channels.cache.find(canSend);

      if (!targetChannel) return;

      const embed = new EmbedBuilder()
        .setColor(COLORS.PRIMARY)
        .setTitle('📬 Rıfkı Abi ModMail Sunucunuza Hoş Geldi!')
        .setDescription(
          'Beni eklediğiniz için teşekkürler! Üyeleriniz artık bana **DM atarak** yetkililerinizle profesyonel destek biletleri açabilecek.\n\n' +
          '### 🚀 10 Saniyede Kurulum\n' +
          '1. Yönetici yetkisiyle **`/kurulum yetkili-rol:@Rolünüz`** yazın *(kategori ve log kanalı otomatik açılır)*.\n' +
          '2. İsterseniz **`/departman ekle`** ile 3 adede kadar departman, **`/sablon ekle`** ile 3 hazır cevap ekleyin.\n' +
          '3. Tüm komutları görmek için **`/yardim`** yazın.'
        )
        .setFooter({ text: 'Rıfkı Abi ModMail • %100 Ücretsiz • made by ygiido' })
        .setTimestamp();

      await targetChannel.send({ embeds: [embed] }).catch(() => null);
    } catch (err) {
      console.error('⚠️ [GuildCreate Hatası]:', err.message);
    }
  }
};
