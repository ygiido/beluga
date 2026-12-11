const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { COLORS, createProgressBar } = require('../../utils/embedHelper');
const ANIMATIONS = require('../../utils/animations');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('askolcer')
    .setDescription('İki kullanıcı arasındaki aşk ve uyum yüzdesini ölçer.')
    .addUserOption(opt =>
      opt.setName('kisi1')
        .setDescription('İlk kişi')
        .setRequired(true)
    )
    .addUserOption(opt =>
      opt.setName('kisi2')
        .setDescription('İkinci kişi (Boş bırakırsanız kendinizle kıyaslar)')
    ),

  async execute(interaction) {
    const user1 = interaction.options.getUser('kisi1');
    const user2 = interaction.options.getUser('kisi2') || interaction.user;

    const today = new Date().toISOString().slice(0, 10);
    const combinedStr = [user1.id, user2.id].sort().join('-') + today;
    let hash = 0;
    for (let i = 0; i < combinedStr.length; i++) {
      hash = (hash << 5) - hash + combinedStr.charCodeAt(i);
      hash |= 0;
    }
    const percent = Math.abs(hash) % 101;

    let comment = '';
    let heart = '💖';

    if (percent >= 90) {
      comment = '🔥 **Destansı Bir Aşk!** Ruh ikizleri birbirini bulmuş, derhal nikah tarihi alın!';
      heart = '💍';
    } else if (percent >= 70) {
      comment = '✨ **Harika Uyum!** Aranızdaki çekim gözle görülür derecede yüksek.';
      heart = '💖';
    } else if (percent >= 50) {
      comment = '☕ **Fena Değil!** Bir kahve içilip biraz daha vakit geçirilirse kıvılcım çakabilir.';
      heart = '💕';
    } else if (percent >= 25) {
      comment = '❄️ **Biraz Soğuk...** Arkadaş kalmak belki de ikiniz için en iyisi.';
      heart = '💔';
    } else {
      comment = '⚡ **Kutup Zıtlığı!** Bir araya gelirseniz nükleer santral patlayabilir!';
      heart = '☠️';
    }

    const embed = new EmbedBuilder()
      .setColor(COLORS.PINK)
      .setTitle(`${heart} Aşk Ölçer (Lovemeter) Sonucu`)
      .setDescription(`
💖 <@${user1.id}> ile <@${user2.id}> arasındaki kimya analiz edildi:

${createProgressBar(percent, 100, 12)}

>>> ${comment}
      `)
      .setThumbnail(ANIMATIONS.social.lovemeter)
      .setFooter({ text: 'Aşk ölçer her gün yenilenen günlük uyum algoritması kullanır.' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  }
};
