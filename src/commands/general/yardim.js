const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ComponentType
} = require('discord.js');
const { COLORS } = require('../../utils/embedHelper');

const CATEGORIES = {
  economy: {
    label: 'Ekonomi & Cüzdan',
    emoji: '🪙',
    description: 'Para kazanma, cüzdan, transfer ve zenginlik sıralaması',
    fields: [
      { name: '`/bakiye [kullanici]`', value: 'Cüzdan ve bankadaki toplam paranızı görüntüler.' },
      { name: '`/gunluk`', value: 'Her 24 saatte bir 2.500 Coin ve 50 XP maaş alırsınız.' },
      { name: '`/calis`', value: '15 dakikada bir bir işte çalışıp 300-800 Coin kazanırsınız.' },
      { name: '`/soygun [hedef]`', value: 'Başka bir üyenin cüzdanını soymayı denersiniz (Yakalanırsanız tazminat ödersiniz!).' },
      { name: '`/transfer [alici] [miktar]`', value: 'Bir üyeye güvenli para gönderirsiniz.' },
      { name: '`/siralama [kategori]`', value: 'Sunucunun en zenginleri ve en yüksek seviyelerini listeler.' }
    ]
  },
  casino: {
    label: 'Kumarhane & Şans Oyunları',
    emoji: '🎰',
    description: 'Slot, Blackjack, Rulet, Yazı-Tura ve Mayın Tarlası',
    fields: [
      { name: '`/slot [bahis]`', value: 'Dönen çarklarla 10 kata kadar büyük ikramiye kazanma şansı!' },
      { name: '`/blackjack [bahis]`', value: 'Krupiyeye karşı butonlarla Kart Çek (Hit) veya Kal (Stand) ile 21 oyna!' },
      { name: '`/rulet [bahis] [secim]`', value: 'Kırmızı/Siyah (2x) veya doğrudan bir sayıya (36x) bahis yatır.' },
      { name: '`/yazitura [tahmin] [bahis]`', value: 'Madeni parayı havaya fırlat ve paranı ikiye katla.' },
      { name: '`/mayintarlasi [bahis]`', value: '12 karedeki elmasları topla, çarpanını katla ve istediğin an Nakit Çek!' }
    ]
  },
  games: {
    label: 'Mini Oyunlar & Düellolar',
    emoji: '🎮',
    description: 'XOX, Taş-Kağıt-Makas, Trivia ve Sayı Tahmin',
    fields: [
      { name: '`/xox [rakip]`', value: 'Bir arkadaşına butonlu 3x3 Tic-Tac-Toe karşılaşması başlat!' },
      { name: '`/tkm [rakip: opsiyonel]`', value: 'Bota karşı veya bir arkadaşına butonlarla gizli seçimli TKM düellosu!' },
      { name: '`/trivia`', value: 'Genel kültür ve oyun bilgini 4 şıklı butonlarla sına, coin kazan!' },
      { name: '`/sayitahmin`', value: 'Botun 1-100 arasında tuttuğu gizli sayıyı tahmin et.' }
    ]
  },
  social: {
    label: 'Sosyal & Profil',
    emoji: '💖',
    description: 'Profil kartı, evlilik, boşanma, itibar ve itiraf',
    fields: [
      { name: '`/profil [kullanici]`', value: 'Seviye, para, biyografi ve evlilik durumunu gösteren kart.' },
      { name: '`/evlen [kullanici]`', value: 'Bir üyeye butonlu evlilik teklifinde bulun!' },
      { name: '`/bosan`', value: 'Mevcut evliliğinizi resmi olarak sonlandırın.' },
      { name: '`/rep [kullanici]`', value: 'Bir kullanıcıya günde 1 kez +1 itibar puanı verin.' },
      { name: '`/itiraf gonder`', value: 'Modal formu ile kimliğiniz tamamen gizli şekilde itiraf gönderin.' },
      { name: '`/itiraf kanal-ayarla [kanal]`', value: 'İtirafların düşeceği kanalı belirleyin (Yönetici).' }
    ]
  },
  fun: {
    label: 'Eğlence & Etkileşim',
    emoji: '🎭',
    description: 'Doğruluk mu Cesaret mi, Aşk Ölçer, Tepkiler, Fal ve Espriler',
    fields: [
      { name: '`/dogrulukcesaret`', value: 'Butonlu Doğruluk, Cesaret veya Rastgele parti oyunu!' },
      { name: '`/askolcer [kisi1] [kisi2]`', value: 'İki kişi arasındaki aşk ve uyum yüzdesini ölçer.' },
      { name: '`/tepki [saril/tokat/op/dans...]`', value: 'Arkadaşlarınıza animasyonlu GIF tepkileri gönderin.' },
      { name: '`/fal`', value: 'Günün tarot kartını çekip gizemli kehanetinizi öğrenin.' },
      { name: '`/espri [tur]`', value: 'Rastgele soğuk espri veya ilginç bilgi paylaşır.' }
    ]
  }
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('yardim')
    .setDescription('Beluga Eğlence Botu komut rehberini ve kategorilerini gösterir.'),

  async execute(interaction) {
    const mainEmbed = new EmbedBuilder()
      .setColor(COLORS.PRIMARY)
      .setTitle('🐋 Beluga Eğlence Botu • Komut Merkezi')
      .setDescription(`
Hoş geldin! **Beluga**, sunucunu canlandırmak için geliştirilmiş en kapsamlı Türkçe eğlence, ekonomi ve oyun botudur.

Aşağıdaki açılır menüden ilgilendiğin kategoriyi seçerek tüm komutları detaylarıyla görebilirsin!
      `)
      .addFields(
        { name: '🪙 Ekonomi & Finans', value: 'Maaş al, çalış, transfer yap ve zengin ol.', inline: true },
        { name: '🎰 Kumarhane', value: 'Blackjack, slot, rulet ve mayın tarlası.', inline: true },
        { name: '🎮 Mini Oyunlar', value: 'XOX, TKM, Trivia ve sayı tahmin.', inline: true },
        { name: '💖 Profil & Evlilik', value: 'Özelleştirilebilir profil, yüzük takma ve itibar.', inline: true },
        { name: '🎭 Parti & Eğlence', value: 'Doğruluk-Cesaret, aşk ölçer ve animasyonlu tepkiler.', inline: true },
        { name: '⚡ Bot Durumu', value: 'Gecikme süresini görmek için `/ping` yazabilirsin.', inline: true }
      )
      .setFooter({ text: 'Kategori değiştirmek için aşağıdaki menüyü kullanın' })
      .setTimestamp();

    const selectMenu = new StringSelectMenuBuilder()
      .setCustomId('help_category_select')
      .setPlaceholder('📖 Bir komut kategorisi seçin...')
      .addOptions(
        Object.entries(CATEGORIES).map(([key, cat]) => ({
          label: cat.label,
          value: key,
          emoji: cat.emoji,
          description: cat.description
        }))
      );

    const row = new ActionRowBuilder().addComponents(selectMenu);

    const response = await interaction.reply({
      embeds: [mainEmbed],
      components: [row]
    });

    const collector = response.createMessageComponentCollector({
      componentType: ComponentType.StringSelect,
      time: 120000
    });

    collector.on('collect', async i => {
      if (i.user.id !== interaction.user.id) {
        return i.reply({ content: 'Bu yardım menüsünü siz açmadınız!', ephemeral: true });
      }

      const selected = i.values[0];
      const categoryData = CATEGORIES[selected];

      if (!categoryData) return;

      const categoryEmbed = new EmbedBuilder()
        .setColor(COLORS.GOLD)
        .setTitle(`${categoryData.emoji} ${categoryData.label}`)
        .setDescription(categoryData.description)
        .addFields(categoryData.fields)
        .setFooter({ text: 'Beluga • Farklı bir kategori seçebilir veya komutları hemen deneyebilirsin!' })
        .setTimestamp();

      await i.update({ embeds: [categoryEmbed], components: [row] });
    });

    collector.on('end', async () => {
      await interaction.editReply({ components: [] }).catch(() => null);
    });
  }
};
