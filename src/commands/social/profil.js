const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');
const userModel = require('../../database/userModel');
const { COLORS, COIN, createProgressBar, formatNumber } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

function getLevelTitle(level) {
  if (level >= 50) return '🌌 Kozmik Efsane';
  if (level >= 35) return '👑 Sunucu Şampiyonu';
  if (level >= 20) return '💎 Elmas Üye';
  if (level >= 10) return '🥇 Usta Oyuncu';
  if (level >= 5) return '🥈 Maceracı';
  return '🥉 Çaylak';
}

function getWealthTitle(total) {
  if (total >= 500000) return '🏦 Para Babası';
  if (total >= 100000) return '🎩 Milyoner';
  if (total >= 25000) return '💰 Varlıklı';
  if (total >= 5000) return '💵 Orta Halli';
  return '🪙 Tutumlu';
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('profil')
    .setDescription('Kendinizin veya başka bir üyenin detaylı profil kartını gösterir.')
    .addUserOption(opt =>
      opt.setName('kullanici')
        .setDescription('Profilini görmek istediğiniz kullanıcı (İsteğe bağlı)')
    ),

  async execute(interaction) {
    const target = interaction.options.getUser('kullanici') || interaction.user;
    const userData = await userModel.getUser(target.id);
    const requiredXp = userData.level * 100;
    const totalWealth = userData.wallet + userData.bank;

    let marriageText = '💔 *Bekar & Özgür*';
    if (userData.married_to) {
      marriageText = `💍 <@${userData.married_to}> ile evli\n📅 *(${userData.marriage_date})*`;
    }

    const levelBadge = getLevelTitle(userData.level);
    const wealthBadge = getWealthTitle(totalWealth);

    const embed = new EmbedBuilder()
      .setColor(COLORS.PURPLE)
      .setAuthor({
        name: `${target.username} • Oyuncu Kimliği`,
        iconURL: target.displayAvatarURL({ dynamic: true })
      })
      .setThumbnail(target.displayAvatarURL({ dynamic: true, size: 256 }))
      .setDescription(`
> 📜 **Biyografi:**
> *"${userData.bio || 'Henüz bir biyografi yazılmadı. Düzenlemek için aşağıdaki butonu kullanabilirsin.'}"*

━━━━━━━━━━━━━━━━━━━━━━━━━━━
🎖️ **Ünvan:** \`${levelBadge}\` • 🏷️ **Sınıf:** \`${wealthBadge}\`
━━━━━━━━━━━━━━━━━━━━━━━━━━━
      `)
      .addFields(
        {
          name: '⭐ Seviye & Deneyim',
          value: `**Level ${userData.level}**\n${createProgressBar(userData.xp, requiredXp, 12)}\n\`${formatNumber(userData.xp)} / ${formatNumber(requiredXp)} XP\``,
          inline: false
        },
        {
          name: '💰 Finansal Durum',
          value: `👛 **Cüzdan:** \`${formatNumber(userData.wallet)}\` ${COIN}\n🏦 **Banka:** \`${formatNumber(userData.bank)}\` ${COIN}\n💎 **Toplam:** \`${formatNumber(totalWealth)}\` ${COIN}`,
          inline: true
        },
        {
          name: '💖 Sosyal Yaşam',
          value: `🎖️ **İtibar (Rep):** \`${userData.rep}\` Puan\n${marriageText}`,
          inline: true
        }
      )
      .setImage(ANIMATIONS.social.profileBanner)
      .setFooter({ text: 'Beluga Topluluk & Eğlence Ekosistemi' })
      .setTimestamp();

    if (target.id === interaction.user.id) {
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('btn_edit_bio')
          .setLabel('✏️ Biyografiyi Düzenle')
          .setEmoji('📝')
          .setStyle(ButtonStyle.Primary)
      );
      return interaction.reply({ embeds: [embed], components: [row] });
    }

    await interaction.reply({ embeds: [embed] });
  }
};
