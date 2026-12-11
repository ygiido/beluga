# 🐋 Beluga - Yeni Nesil Discord Eğlence & Topluluk Botu

Beluga; sunucunuza canlılık katmak için geliştirilmiş, **Dank Memer**, **Mudae** ve **GamesROB** gibi küresel lider eğlence botlarının en sevilen dinamiklerini bir araya getiren Türkçe, modern ve interaktif bir Discord eğlence botudur.

Tüm oyunlar ve etkileşimler Discord'un en güncel arayüz bileşenleri (**Butonlar, Açılır Seçim Menüleri ve Modal Formları**) ile donatılmıştır.

---

## 🎯 Özellikler ve Komut Listesi

### 🪙 1. Ekonomi & Finans
* **`/bakiye [kullanıcı: opsiyonel]`**: Cüzdan, banka ve toplam net değeri şık formatta görüntüler.
* **`/gunluk`**: Her 24 saatte bir 2.500 Coin ve 50 XP günlük maaş sağlar.
* **`/calis`**: 15 dakikada bir eğlenceli meslek senaryolarıyla 300-800 Coin ve XP kazandırır.
* **`/soygun [hedef]`**: Başka bir üyenin cüzdanını soymayı dener (%45 başarı şansı, başarısızlık durumunda mahkeme cezası ödenir).
* **`/transfer [alici] [miktar]`**: Kullanıcılar arasında güvenli para transferi.
* **`/siralama [kategori]`**: Sunucunun en zenginleri, en yüksek seviyeleri veya en çok itibar (Rep) alan üyelerinin liderlik tablosu.

### 🎰 2. Kumarhane & Şans Oyunları
* **`/slot [bahis]`**: Animasyonlu slot çarkları, meyve ve elmas kombinasyonları ile 10 kata kadar (`7️⃣ 7️⃣ 7️⃣`) jackpot ikramiyesi.
* **`/blackjack [bahis]`**: Krupiyeye karşı butonlu **Kart Çek (Hit)** ve **Kal (Stand)** seçenekleriyle tam teşekküllü 21 oyunu.
* **`/rulet [bahis] [secim]`**: 🔴 Kırmızı, ⚫ Siyah veya doğrudan bir sayıya (0-36) bahis oynama (36 kata kadar kazanç).
* **`/mayintarlasi [bahis]`**: 12 karelik alanda mayınlara basmadan elmasları toplayın; her elmasla çarpanı katlayıp istediğiniz an **Nakit Çek (Cashout)** yapın!
* **`/yazitura [tahmin] [bahis]`**: Madeni para atışı ile bahsinizi anında ikiye katlayın.

### 🎮 3. Mini Oyunlar & Düellolar
* **`/xox [rakip]`**: Bir arkadaşınıza 3x3 Discord buton ızgarası üzerinden hamle hamleye Tic-Tac-Toe karşılaşması başlatın.
* **`/tkm [rakip: opsiyonel]`**: Bota karşı veya bir arkadaşınıza butonlarla gizli seçimli Taş-Kağıt-Makas düellosu.
* **`/trivia`**: 4 şıklı butonlarla genel kültür ve oyun dünyası bilgi yarışması (Doğru cevap coin ve XP kazandırır).
* **`/sayitahmin`**: Botun 1-100 arasında tuttuğu sayıyı yönlendirmelerle (daha büyük/küçük) tahmin etme oyunu.

### 💖 4. Sosyal & Profil Ekosistemi
* **`/profil [kullanıcı: opsiyonel]`**: Seviye (Level/XP barı), cüzdan, eş, itibar puanı ve biyografinizi gösteren detaylı profil kartı.
  * Kart altındaki **`✏️ Biyografiyi Düzenle`** butonu Discord Modal formunu açarak anında güncelleme imkanı sunar.
* **`/evlen [kullanıcı]`**: Bir kullanıcıya butonlu (Kabul Et / Reddet) romantik evlilik teklifi gönderir.
* **`/bosan`**: Mevcut evliliği resmi olarak sonlandırır.
* **`/rep [kullanıcı]`**: Günde 1 kez bir arkadaşınıza +1 itibar puanı kazandırır.
* **`/itiraf gonder`**: Modal penceresi üzerinden kimliğiniz tamamen gizli tutularak itiraf yapmanızı sağlar.
* **`/itiraf kanal-ayarla [kanal]`**: İtirafların gönderileceği kanalı belirler (Yönetici yetkisi gerektirir).

### 🎭 5. Parti & Etkileşim Araçları
* **`/dogrulukcesaret`**: Butonlu (🟢 Doğruluk, 🔴 Cesaret, 🎲 Rastgele) parti oyunu.
* **`/askolcer [kisi1] [kisi2]`**: İki kullanıcı arasındaki aşk ve uyum yüzdesini özel bar göstergesiyle hesaplar.
* **`/tepki [saril/tokat/op/patpat/cak/dans/agla/cay]`**: Hareketli ve yüksek çözünürlüklü GIF'lerle sunucuda arkadaşlarınıza tepki gönderin.
* **`/fal`**: Günün Tarot kartını çekerek gizemli kehanetinizi okuyun.
* **`/espri [tur]`**: Soğuk espriler veya ilginç genel kültür bilgileri.

### ⚙️ 6. Genel & Bilgi
* **`/yardim`**: Açılır seçim menülü (Select Menu), kategorilere ayrılmış interaktif yardım rehberi.
* **`/ping`**: Botun gecikme süresi, API ping'i ve bellek kullanımını test eder.

---

## 🚀 Kurulum (MongoDB + Render + UptimeRobot)

1. Proje bağımlılıklarını yükleyin:
   ```bash
   npm install
   ```

2. `.env` dosyanıza (veya Render **Environment Variables** ekranına) değişkenlerinizi ekleyin:
   ```env
   DISCORD_TOKEN=your_bot_token_here
   MONGODB_URI=mongodb+srv://kullanici:sifre@cluster.mongodb.net/beluga?retryWrites=true&w=majority
   PORT=3000
   ```

3. Botu başlatın:
   ```bash
   npm start
   ```

4. **Render + UptimeRobot:**
   * Bot başladığında `0.0.0.0:$PORT` adresinde dahili bir sağlık kontrolü sunucusu açar (`GET /`, `HEAD /`, `GET /health`).
   * UptimeRobot'ta **HTTP(s)** monitörü ekleyip Render URL'nizi (`https://servis-adin.onrender.com/health`) 5 dakikalık aralıkla izlemeye alabilirsiniz.
