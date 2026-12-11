const JOKES = [
  "Adamın biri gülmüş, bahçeye dikmişler.",
  "Geçen gün bir espri yaptım, hava durumu bile soğudu.",
  "Röntgen Filmi çektirdik, yakında sinemalarda!",
  "Yıkanan Ton Balığına ne denir? — Washington!",
  "En temiz böcek hangisidir? — Hamamböceği!",
  "Adamın biri güneşte yanmış, ayda donmuş.",
  "Seven ne yapmaz? — Sekiz yapar.",
  "Gözlüklerin numarası varmış ama kimseyi arayamıyormuş.",
  "Dondurmayı çok seviyorum, çünkü onda hiç sıcaklık yok.",
  "Sinemada film kopmuş, hemen iğne iplik getirmişler."
];

const FACTS = [
  "Bal arıları yüzleri tanıyabilir ve hatırlayabilir.",
  "Ahtapotların tam 3 tane kalbi ve mavi kanı vardır.",
  "Venüs gezegeninde bir gün, bir yıldan daha uzundur!",
  "Kutup ayılarının derisi aslında siyahtır ve tüyleri şeffaftır.",
  "Çilek aslında bir meyve değil, bir çiçeğin şişmiş sapıdır; üzerindeki minik noktalar gerçek meyveleridir.",
  "Flamingolar sadece kafaları baş aşağı iken yemek yiyebilirler.",
  "Satürn ve Jüpiter'de elmas yağmurları yağmaktadır.",
  "Mavi balinanın dili bir fil kadar ağırdır.",
  "Uyurken koku alma duyumuz neredeyse tamamen kapanır."
];

const TAROT = [
  { card: "🌟 Yıldız (The Star)", meaning: "Umut, ilham ve şans seninle! Önündeki günlerde beklemediğin bir kapı açılabilir." },
  { card: "☀️ Güneş (The Sun)", meaning: "Saf neşe ve başarı! Çevrendekilere ışık saçıyorsun, bugün şans oyunlarında şansın yüksek olabilir." },
  { card: "🌙 Ay (The Moon)", meaning: "Bilinmezlikler ve gizli sırlar. Bir karar vermeden önce duygularını dinlemeli ve acele etmemelisin." },
  { card: "🎡 Kader Çarkı (Wheel of Fortune)", meaning: "Hayatında ani bir döngü değişimi yaklaşıyor. Hazır ol, şans senden yana dönebilir!" },
  { card: "👑 İmparator (The Emperor)", meaning: "Güç, liderlik ve kararlılık. Hedefine giden yolda otoriteni kurma zamanı." },
  { card: "🧙 Büyücü (The Magician)", meaning: "Yeteneklerin ve potansiyelin zirvede! İstediğin şeyi elde etmek için gereken her şeye sahipsin." },
  { card: "⚖️ Adalet (Justice)", meaning: "Geçmişte yaptığın iyiliklerin karşılığını alma vakti. Denge ve dürüstlük kazanacak." }
];

function getRandomJoke() {
  return JOKES[Math.floor(Math.random() * JOKES.length)];
}

function getRandomFact() {
  return FACTS[Math.floor(Math.random() * FACTS.length)];
}

function getRandomTarot() {
  return TAROT[Math.floor(Math.random() * TAROT.length)];
}

module.exports = {
  getRandomJoke,
  getRandomFact,
  getRandomTarot
};
