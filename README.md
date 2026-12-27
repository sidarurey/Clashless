# Clashless

[![CI](https://github.com/sidarurey/Clashless/actions/workflows/ci.yml/badge.svg)](https://github.com/sidarurey/Clashless/actions/workflows/ci.yml)

_Bilgi'nin dersleri, senin programın._

> **In English:** Clashless is an unofficial course schedule planner for İstanbul Bilgi University students. It suggests
> courses, finds section combinations that don't clash and ranks them by the student's preferences.
> Built with React and TypeScript. The live site currently runs on sample data.

İstanbul Bilgi Üniversitesi öğrencilerinin **en iyi ders programını en rahat, en kolay ve en hızlı şekilde**
kurması için bir planlayıcı: doğru dersleri (alttan, müfredat, seçmeli paketleri) bulur, kolay ve zor dersleri
dengeler, çakışmaları seçmeden önce gösterir ve haftanı senin tercihlerine göre kurar.

**Dene:** [clashless.vercel.app](https://clashless.vercel.app) (şimdilik örnek veriyle)

> ⚠️ Resmi değildir. Ders saatlerini kayıttan önce SIS'ten doğrulayın.

![Clashless: örnek öğrenciyle kurulmuş bir program](docs/img/ekran-acik.png)

<sub>Ekran görüntüsü **örnek dönemden**: ders saatleri, hocalar ve puanlar uydurmadır. Gerçek dönem verisi
gelene kadar site bu örnekle denenebilir; "Örnek öğrenciyle dene" tüm akışı tek tıkla gösterir.</sub>

## Problem

Bilgi'de bir dönemin programını kurmak birkaç ayrı derdin üst üste binmesi:

- **Hangi dersleri almalıyım?** Alttan kalanlar, müfredatta sırası gelenler, seçmeli paketlerinden uygun olanlar
  ve ön koşullar SIS'te dağınık; öğrenci bunları elle eşleştiriyor.
- **Hangisi kolay, hangisi zor?** Seçmeli seçerken ya da dönemi dengelerken dersin yükü ve zorluğu görünmüyor.
- **Hangi section'lar sığar?** SIS çakışmayı ancak ders seçildikten sonra gösteriyor; uygun kombinasyon
  deneme-yanılmayla aranıyor. (Çıkış noktası: bir öğrencinin 2026 Güz programında 4 çakışma, toplam 5 saat.)
- **Haftam nasıl olacak?** Boş gün, iş/kulüp saatleri, öğle arası, kampüse kaç gün gelineceği hesaba katılmıyor.
- **Kayıt günü bir yarış.** SIS önce alttan dersleri aldırır, sonra dönemin derslerini paket halinde sunar.
  Çakışma çıkınca öğrenci geri dönüp alttan dersin section'ını değiştirir ve paketleri yeniden dener. Sistem en
  yoğunken bu deneme-yanılma sürerken seçmeliler dolar; herkes uzun süre sistemde kaldığı için yoğunluk da artar.

Clashless bunları tek yerde çözer: ders durumunu yapıştırırsın, doğru dersler ve kolay seçmeliler önerilir,
tercihlerini seçersin, en iyi programlar saniyeler içinde sıralanır; danışmana gidecek metin, takvim ve resim tek tıkla hazır.

**Amaç:** herkes istediği programı kayıttan **önce**, sakin kafayla hazırlasın; kayıt günü SIS'e girip hazır
listeyi sırayla seçsin (önce alttan, sonra paket, en son seçmeli; dolan section için yedeği hazır) ve hızlıca
çıksın. Öğrenci rahat eder; herkes kısa sürede işini bitirdiği için SIS'teki yoğunluk da azalır. Bu yalnız
öğrenciye değil okula da yarar.

## Özellikler

### Doğru dersler

- **Ders durumum (isteğe bağlı):** SIS "Mevcut Müfredat" sayfasını yapıştır → C ve üstüyle geçilen dersler
  aramada gizlenir, C-/D+/D "tekrar alınabilir" etiketi alır, kalınan dersler otomatik "zorunlu" eklenir. Metin
  yalnızca tarayıcıda işlenir; sunucuya gitmez, paylaşım linkine girmez, "Bu cihazda hatırla" seçilmezse diske yazılmaz.
- **Ders durumu tablosu:** yapıştırılan müfredat dönem, ders, not ve durumla (geçti / tekrar alınabilir / alttan /
  sürüyor / alınmadı / seçmeli boşluk) tek tabloda; yalnız tarayıcıda.
- **Müfredat ve seçmeli paket önerileri:** sırası gelen dersler ve bu dönem açılan seçmeliler listelenir;
  "Hepsini ekle" ile tek tıkla sepete girer (ön koşulu eksik görünenler atlanır ve söylenir).
- **Seçmeli kuralları:** her seçmeli boşluğa tek ders (aynı liste başka dönemde de varsa o ayrı bir hak); boşluk
  dolunca diğer seçenekler "ile değiştir" olur. Seçmeliden kalınca aynı ders zorunlu eklenmez, boşluk yeniden
  açılır; düşük notla geçilen seçmeli için not yükseltme önerisi isteğe bağlıdır.
- **Bölümünü seç:** ders durumunu yapıştırmak istemeyen öğrenci bölümünü ve kaydolacağı dönemi seçer, o dönemin
  zorunluları ve seçmelileri önerilir (dönem listesi bölümün uzunluğuna göre: 2 ya da 4 yıl).
- **Müfredat ilerlemesi:** ders durumu yüklüyken kaç kredi geçildiği, kaçının sürdüğü (yalnızca tarayıcıda).
- **Ders ayrıntısı:** not dağılımı, devam şartı, haftalık konular, ön koşul ve "geçince açılan dersler".
- **Ön koşul uyarıları:** eksik ön koşul ve "SIS: uygun değil" durumu aramada, sepette ve önerilerde adıyla yazar.
- **Ders ara, sepete ekle:** kod, ad ya da hoca adıyla; Türkçe karakter ve boşluk duyarsız (`cmpe351`,
  `veritabanı`), bölüm koduna göre süz. Enter ilk sonucu ekler; sepet toplam AKTS'yi gösterir (istersen kendi
  AKTS sınırını yaz, aşınca uyarır), çıkarılan ders geri alınabilir.

### Kolay ve zor dengesi

- **Ders zorluk puanları:** ara sınav, final ve proje/ödev için ayrı 1–10 puan ve gerekçe; genel puan not
  ağırlıkları ve ders yüküyle hesaplanır ([ölçek](docs/zorluk-olcegi.md)). Her puanın altında tıklamadan
  görünen not: "Ders müfredatından tahmin; hocayı ya da section'ı değerlendirmez, öğrenci görüşü değildir."
- **Kolay ve programına sığan seçmeliler üstte:** öneriler önce gösterilen programa sığanlar (✓), sonra kolaydan
  zora sıralı; en kolay sığan işaretli. Aramada "Kolaydan zora sırala" ve "Yalnızca programıma sığanlar".
- **Program özeti:** haftalık ders saati, kampüs günü, boş saat, ilk/son ders saati, toplam AKTS ve ortalama
  zorluk; ağır bir dönemde kolay seçmelilere yönlendirir.

### Sığan section'lar

- **Aramada saat özeti:** her sonuçta teori section'larının günü ve saati ("Pzt 9–11, Per 13"); lab/PS hariç.
- **Seçmeden önce uyarı:** her section'ın yanında "⚠ EEEN 103 ile Salı 16:00'da çakışır".
- **Otomatik program üretici:** her ders için teori + kendi lab/PS section'ı kombinasyonları puana göre sıralı (en fazla 200).
- **Section türü:** teori, lab ve PS ayrı tutulur; bir ders hem lab hem PS istiyorsa ikisi de programa girer.
- **Zorunlu / isteğe bağlı dersler:** tam sepet sığmazsa isteğe bağlı dersleri bırakır ve söyler.
- **"Neden olmuyor?" açıklaması:** çakışan ders çiftleri, "şu ders bırakılırsa N program var" ve
  "şu tercihi kapatırsan N program var" önerileri.
- **Kontrollü çakışma modu:** alttan ders gibi durumlar için en fazla N saat çakışmaya izin verir, çakışmaları
  danışmana götürülecek şekilde kırmızıyla işaretler.
- **Çapraz lab:** hoca onayıyla başka section'ın labını almak için ders bazında seçenek.

### Rahat bir hafta

- **Tercihler:** boş gün (dönemde hafta sonu dersi varsa Cumartesi/Pazar da), en erken ve en geç ders saati
  ("18:00'den sonra olmasın"), boşlukları azalt, section sabitle/hariç tut; tek dokunuşla hızlı
  tercihler (Sabah dersi yok · Cuma boş · Öğle arası · Az gün).
- **Sırala, favorile, karşılaştır:** programları en az gün / en az boşluk / en geç başlayana göre sırala, beğendiklerini
  yıldızla ve yan yana karşılaştır.
- **Kampüs uyarısı:** aynı gün arada mola olmadan farklı kampüse geçiş varsa söyler.
- **Meşgul saatler, öğle arası, kampüse daha az gün:** "Salı 13–15 işteyim" gibi saatlere ders konmaz (takvim
  uygulamasından .ics dosyası seçilirse haftalık etkinlikler kendiliğinden eklenir; dosya cihazdan çıkmaz); her gün
  12:00–14:00 arasında bir saat boş kalabilir; az günlü programlar öne çıkar.
- **Koyu pano tasarımı (isteyene açık tema):** üst banttaki düğmeyle açık temaya geçilir, seçim bu cihazda
  hatırlanır. Üstte programın özeti (haftalık saat, kampüs günü, boşluk, AKTS), hemen altında
  "Kayıt günü modu"; haftalık tabloda aynı dersin ardışık saatleri tek blok. Telefonda alt çubuk, düğmeler tam genişlik.

### Telefonda rahat

- **Alt gezinme çubuğu:** Dersler · Tercihler · Program (kaç program bulunduğu üstünde); tek dokunuşla ilgili bölüme;
  ekranda görünen bölüm vurgulu (alt çizgi).
- **Gün gün liste:** dar ekranda tablo yerine her ders tam okunur (saat, section, tür, derslik, hoca); istenirse tablo.
- **Bloğa dokununca ayrıntı**, **parmakla kaydırarak** sonraki/önceki program, katlanır tercihler (kapalıyken özet).
- **Paylaş:** telefonun paylaşım menüsü (WhatsApp vb.); **telefon için dikey resim** (1080×1920, galeri/hikâye).
- **Uygulama gibi:** ana ekrana eklenebilir (Android ve iPhone simgeleri, yükleme ipucu); en az 44 px dokunma alanları.
  Gerçek tarayıcı testleri telefon (412 px) ve en dar ekran (320 px) için ayrıca çalışır.

### Kayıt günü hızlı

- **3 adımda program:** ders durumunu yapıştır → önerilenleri ekle → tercihlerini seç. Programlar arasında ← / →.
- **Kayıt listesi:** SIS'e girilecek ders ve section kodlarını tek tıkla kopyala; ders durumun yüklüyse liste SIS
  sırasıyla başlıklara ayrılır (1. Alttan, 2. Paket, 3. Seçmeli).
- **Kayıt öncesi son kontrol:** kayıt modunun başında alttan dersler, sığmayan ders, seçmeli boşluklar, AKTS sınırı,
  ön koşul ve çakışma tek listede ✓/⚠ olarak.
- **Kayıt geri sayımı:** dönem verisinde kayıt tarihleri (ve isteğe bağlı açılış saati) varsa üstte kaç gün kaldığı yazar; "Kayıt gününü takvimime ekle" 30 dk önce alarmlı tek etkinlik (.ics) indirir.
- **Kayıt günü modu:** büyük yazıyla tek ekran (A−/A+ ile 3 kademe, cihazda hatırlanır); açıkken telefon ekranı
  kararmaz (destekleyen tarayıcıda); "Yazdır" listeyi ve QR kodunu tek sayfa, büyük yazıyla yazdırır; en üstte "Sıradaki ders" kartı (SIS sırasıyla işaretlenmemiş ilk
  ders, kod ve section kopyalama düğmeleriyle); her dersin altında seçilen section'ların gün ve saati
  ("Pzt 09:00–12:00") yazar, SIS'te doğru section'ı seçtiğini doğrularsın; ders koduna dokununca kopyalanır (düğmede 2 saniye `✓ Kopyalandı` görünür), section kodları ayrı
  düğmeyle kopyalanır; section dolarsa programın geri
  kalanını bozmayan alternatif yazar; QR kodla programı telefona aktar (link çok uzunsa QR'ın okunmayabileceğini söyler). SIS'te eklediğin dersleri işaretleyip
  ilerlemeyi takip edersin; işaretler yalnızca bu cihazda, dönem başına saklanır, yedek section'a geçince
  diğerleri silinmez. Kayda kaç gün kaldığı en üstte yazar.
- **Bu programı kilitle:** beğendiğin programın section'larını sabitle; ders ekleyip çıkarırken korunur.
- **"Bu section dolarsa" B planı:** kayıt modu içindeki "Section doldu" düğmesi seçili section'ı programdan çıkarıp
  programı yeniden hesaplar; SIS'te eklenmiş olarak işaretlediğin diğer derslerin section'ları sabit kalır. Sonucu
  geri alabilirsin.
- **Planlarım:** birden çok planı (A planı, B planı…) adlandırıp kaydet, tek tıkla aralarında geç (yükleme ve
  silme geri alınabilir). Planları dosyaya kaydedip başka cihazda dosyadan yükleyebilirsin; dosyaya ders durumu ve
  not girmez.
- **Danışman için metin ve PNG**, **takvime aktar (.ics)** (dönem boyunca haftalık, İstanbul saati, resmi
  tatiller atlanır), **yazdır** (yalnızca haftalık tablo).
- **Saati değişen dersler:** ders verisi güncellenince sepetteki ya da kayıtlı plandaki bir dersin saati değiştiyse sitede not çıkar; `npm run merge` de önceki dosyaya göre eklenen/silinen/saati değişen section raporunu yazar.
- **Paylaşım linki:** sepet ve tercihler URL'de; öğrenci notları asla linke girmez. Sepetin doluyken açılan link önce "Yükleyeyim mi?" diye sorar (geri alınabilir).
- **İnternetsiz çalışma:** site bir kez açıldıktan sonra ağ yavaşlasa ya da kesilse de son görülen veriyle
  çalışır ve bunu açıkça söyler (PWA); telefona uygulama gibi eklenebilir. Yeni sürüm çıkınca "Yenile" önerir;
  beklenmeyen bir hatada beyaz ekran yerine kayıtlı verileri sıfırlama seçeneği ve yalnız sürüm + teknik mesaj
  içeren "Hata ayrıntısını kopyala" çıkar. Cihazdaki kayıt açılışta
  alan alan doğrulanır: bozulan bir alan (ör. tercihler) varsayılana döner, sepet ve planlar korunur.

Yolda (Ocak 2027 sürümü): gerçek Bahar 2027 verisi, tüm fakülteler.

## Nasıl çalışır?

```
ECTS ders sayfası ──(yer imi, kullanıcı tıklar)──▶ data-raw/<dönem>/*.schedule.json
                                                        │ npm run merge
                                                        ▼
                                             public/data/<dönem>.json (statik)
                                                        │ fetch
                                                        ▼
  React arayüzü ──istek──▶ Web Worker: çözücü ──sonuç / açıklama──▶ haftalık tablo
```

**Çözücü** (`src/solver/`): her ders için olası (teori + lab) seçenekleri, haftayı 7 × 14 bitlik maskeyle
temsil eder (`WeekMask`). Arama, dal-sınır yöntemli geri izlemedir:

- her adımda **en az uyumlu seçeneği kalan ders** yerleştirilir; hiçbir yere sığmayan ders kalırsa dal anında kesilir,
- seçenekler artış maliyetine göre denenir,
- sonuç listesi dolunca, alt sınırı (çakışma saati × 10 + kampüs günü × 2) en kötü sonuçtan kötü olmayan
  dallar budanır,
- süre bütçesi (1,5 sn) tam sepet ve "isteğe bağlı ders bırakma" seviyeleri arasında paylaştırılır.

Doğruluk, küçük sepetlerde kaba kuvvet referansıyla test edilir.

## Veri etiği

Ders saatleri üniversitenin herkese açık ECTS kataloğundan alınır. Sitenin `robots.txt` kuralına uyulur:
otomatik bot yoktur; veri, sayfayı tarayıcıda açan bir kişinin tıkladığı bir yer imi (bookmarklet) ile
ders ders kaydedilir. Yer imi yanlış dönemde ya da tek section filtresiyle açılmış sayfayı reddeder.
Bölümünün verisini eklemek isteyen gönüllüler sitedeki **/yer-imi.html** sayfasından yer imini kurabilir.
Öğrenci ders durumu yalnızca tarayıcıda işlenir; "Bu cihazda hatırla" seçilmezse diske de yazılmaz. Hesap, çerez
ya da kimlik bilgisi yoktur. Kullanım çerezsiz Vercel Web Analytics ve Speed Insights ile ölçülür: "program
oluşturuldu" olayı yalnızca ders sayısını taşır, paylaşım linkinin `#` kısmı ölçümden çıkarılır. Yayında sıkı
güvenlik başlıkları (CSP vb., `vercel.json`) kullanılır. Sayfanın altındaki "Cihazdaki verilerim" bölümü bu tarayıcıda saklananları (planlar,
favoriler, kayıt günü işaretleri, hatırlanan ders durumu) gösterir, tek tek siler; paylaşılan cihaz için onaylı "Tümünü temizle" de var. Ne nerede işlenir ve nasıl
silinir:
[gizlilik sayfası](public/gizlilik.html). Özet: [veri etiği sayfası](public/veri-etigi.html). Veri güncelleme yöntemi: [docs/veri-guncelleme.md](docs/veri-guncelleme.md).

## Yerelde çalıştırma

Node.js 22 gerekir.

```bash
npm install
npm run dev
```

| Komut                                                      | Ne yapar                                                     |
| ---------------------------------------------------------- | ------------------------------------------------------------ |
| `npm test`                                                 | Vitest birim/bileşen testleri                                |
| `npm run lint`                                             | ESLint + Prettier kontrolü                                   |
| `npm run build`                                            | Tip kontrolü + üretim derlemesi                              |
| `npm run bookmarklet`                                      | Veri toplama yer imini üretir (`dist-tools/bookmarklet.txt`) |
| `npm run merge -- --term 2026-2 --label "2026-2027 Bahar"` | Ders dosyalarını dönem verisinde birleştirir                 |
| `npm run demo`                                             | Örnek dönemi (uydurma veri) yeniden üretir                   |
| `npm run icons`                                            | `public/icon.svg`'den telefon simgelerini (PNG) üretir       |

## Teknoloji

Vite · React 18 · TypeScript (strict) · Tailwind CSS · zod · zustand · Web Worker · PWA (Workbox) ·
Vitest + Testing Library · Playwright (masaüstü, telefon, 320 px; axe erişilebilirlik denetimi açık ve koyu temada ana sayfa, ders ayrıntısı,
tercihler, karşılaştırma ve kayıt modunu kapsar) · GitHub Actions ·
Vercel (Web Analytics, Speed Insights)

## In English

Clashless is an unofficial course-schedule planner for Istanbul Bilgi University students. It finds the courses a
student needs (retakes, curriculum, elective slots), balances easy and hard courses, and searches every section
combination in a Web Worker to rank clash-free weekly schedules by the student's preferences (free days, busy
hours, lunch break, daily hour cap). A registration-day mode lists sections in the order SIS asks for them, works
offline, and recomputes instantly when a section is full. All student data stays in the browser; course data comes
from the public ECTS catalogue via a user-run bookmarklet, never by scraping.

Stack: React 18, TypeScript (strict), zod, zustand, Web Worker branch-and-bound solver (checked against brute force on
300 random cases), PWA, Vitest and Playwright (desktop, phone, 320 px, axe accessibility) on GitHub Actions, Vercel.

## Proje belgeleri

- Mimari ve çözücü: [docs/mimari.md](docs/mimari.md)
- Katkı kuralları (ajanlar ve insanlar): [docs/katki-kurallari.md](docs/katki-kurallari.md) · Görev listesi: [docs/gorevler.md](docs/gorevler.md)
- Tasarım: [docs/tasarim.md](docs/tasarim.md)
- Uygulama planı: [docs/ilk-plan.md](docs/ilk-plan.md)

## Lisans

MIT
