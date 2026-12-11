const TRIVIA_QUESTIONS = [
  {
    question: "Türkiye Cumhuriyeti'nin başkenti neresidir?",
    options: ["İstanbul", "Ankara", "İzmir", "Bursa"],
    answer: 1
  },
  {
    question: "Güneş sistemimizdeki en büyük gezegen hangisidir?",
    options: ["Satürn", "Mars", "Jüpiter", "Venüs"],
    answer: 2
  },
  {
    question: "Periyodik tabloda 'Au' sembolü hangi elementi temsil eder?",
    options: ["Gümüş", "Altın", "Bakır", "Alüminyum"],
    answer: 1
  },
  {
    question: "Mona Lisa tablosunu kim yapmıştır?",
    options: ["Leonardo da Vinci", "Pablo Picasso", "Vincent van Gogh", "Michelangelo"],
    answer: 0
  },
  {
    question: "Dünyanın en derin noktası neresidir?",
    options: ["Bermuda Şeytan Üçgeni", "Mariana Çukuru", "Baykal Gölü", "Büyük Kanyon"],
    answer: 1
  },
  {
    question: "The Witcher serisinin ana karakteri olan 'Rivyalı Geralt' hangi unvanla bilinir?",
    options: ["Beyaz Kurt", "Karanlık Şövalye", "Kızıl Ejder", "Gölge Avcısı"],
    answer: 0
  },
  {
    question: "Minecraft ilk olarak hangi yıl piyasaya sürülmüştür?",
    options: ["2009", "2011", "2013", "2007"],
    answer: 0
  },
  {
    question: "Hangi hayvanın sütü pembedir?",
    options: ["Zebra", "Hipopotam", "Flamingo", "Zürafa"],
    answer: 1
  },
  {
    question: "Dünya Kupası'nı en çok kazanan ülke hangisidir?",
    options: ["Almanya", "İtalya", "Arjantin", "Brezilya"],
    answer: 3
  },
  {
    question: "Osmanlı İmparatorluğu'nun ilk padişahı kimdir?",
    options: ["Fatih Sultan Mehmet", "Osman Gazi", "Orhan Gazi", "Yıldırım Bayezid"],
    answer: 1
  },
  {
    question: "Hangi gezegen 'Kızıl Gezegen' olarak bilinir?",
    options: ["Mars", "Venüs", "Merkür", "Uranüs"],
    answer: 0
  },
  {
    question: "İnternetin atası sayılan ilk askeri ağ projesinin adı nedir?",
    options: ["ARPANET", "Ethernet", "Intranet", "CERN"],
    answer: 0
  },
  {
    question: "Dünyadaki en uzun nehir hangisidir?",
    options: ["Amazon", "Nil", "Yangtze", "Mississippi"],
    answer: 1
  },
  {
    question: "Harry Potter'ın şimşek şeklindeki yara izi nerededir?",
    options: ["Sol yanağında", "Alnında", "Boynunda", "Elinde"],
    answer: 1
  },
  {
    question: "İnsan vücudundaki en güçlü kas hangisidir?",
    options: ["Pazu kası", "Kalp kası", "Çene kası (Masseter)", "Uyluk kası"],
    answer: 2
  }
];

function getRandomTrivia() {
  return TRIVIA_QUESTIONS[Math.floor(Math.random() * TRIVIA_QUESTIONS.length)];
}

module.exports = {
  TRIVIA_QUESTIONS,
  getRandomTrivia
};
