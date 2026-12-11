const TRUTHS = [
  "Hayatında birine söylediğin en büyük yalan neydi?",
  "Discord'da birine platonik olarak aşık oldun mu?",
  "Telefonunda kimsenin görmesini istemediğin en son ekran görüntüsü ne?",
  "Son 24 saat içinde yaptığın en utanç verici şey neydi?",
  "Eğer bir günlüğüne görünmez olsaydın ilk ne yapardın?",
  "Bu sunucuda gizliden gizliye en gıcık olduğun kişi kim?",
  "En son ne zaman ve ne için ağladın?",
  "Hayatında aldığın en kötü hediye neydi ve ona ne yaptın?",
  "Kimsenin bilmediği gizli bir takıntın veya tuhaf bir alışkanlığın var mı?",
  "Bir adada mahsur kalsan bu sunucudan yanına alacağın tek kişi kim olurdu?",
  "Aynaya bakıp 'Ben ne harika insanım' dediğin en saçma an neydi?",
  "Ailenden sakladığın en büyük sır nedir?",
  "Eski sevgiline mesaj attığın en son an ne zamandı?",
  "En son hangi yalanı söyledin?",
  "Gece rüyanda gördüğün ve seni en çok şaşırtan şey neydi?",
  "Birini gizlice stalklarken yanlışlıkla beğendiğin oldu mu?",
  "Şu anki cüzdanında veya bankanda ne kadar para var?",
  "Çocukken inandığın en saçma şey neydi?",
  "Günde kaç saatini telefonda/ekran başında harcıyorsun?",
  "En büyük fobin nedir?"
];

const DARES = [
  "Sunucudaki rastgele birine DM'den 'Sana söylemem gereken bir şey var...' yazıp 2 dakika cevap verme!",
  "Durumunu (Custom Status) 10 dakika boyunca 'Beluga Bot hayranıyım' yap!",
  "Ses kanalındaysan 30 saniye boyunca opera sanatçısı gibi konuş!",
  "Ses kanalındaysan en sevdiğin şarkının nakaratını yüksek sesle söyle!",
  "Sohbete en son aldığın fotoğrafı hiçbir açıklama yapmadan gönder!",
  "Rastgele bir arkadaşına 'Seninle gurur duyuyorum' yaz!",
  "Profil fotoğrafını 15 dakikalığına komik bir kedi yap!",
  "Gruptaki birine çok ciddi bir tonda evlenme teklifi et!",
  "En komik veya en kötü espri yeteneğini gösteren bir ses kaydı at!",
  "Sohbete gözün kapalı bir cümle yazmayı dene ve düzeltmeden gönder!",
  "Önündeki masada duran rastgele bir eşyayı 1 dakika boyunca pazarlamaya çalış!",
  "Bir sonraki turuna kadar konuştuğun her cümlenin sonuna 'efendim' ekle!",
  "En son dinlediğin 3 şarkıyı sohbete itiraf et!",
  "Sohbete hızlıca bir tekerleme yazmayı dene!",
  "Ses kanalındaki herkese samimi bir iltifatta bulun!"
];

function getRandomTruth() {
  return TRUTHS[Math.floor(Math.random() * TRUTHS.length)];
}

function getRandomDare() {
  return DARES[Math.floor(Math.random() * DARES.length)];
}

module.exports = {
  TRUTHS,
  DARES,
  getRandomTruth,
  getRandomDare
};
