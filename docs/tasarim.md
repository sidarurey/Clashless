# Clashless — Bilgi öğrencileri için ders programı planlayıcı

*Tasarım belgesi · 4 Aralık 2026 · Durum: onay bekliyor*

## 1. Amaç ve neden

İstanbul Bilgi Üniversitesi'nde ders seçimi SIS üzerinden yapılıyor. SIS çakışmayı **ancak ders seçildikten sonra** (kırmızıyla) gösteriyor; seçmeden önce "bu şubeyi alırsan şununla çakışır" demiyor. Alttan/üstten ders alan öğrenciler uygun şube kombinasyonunu elle, deneme-yanılmayla arıyor. (Örnek: proje sahibinin 2026 Güz programında 4 çakışma var: Salı 10–11 EEEN 103 ↔ CMPE 331, Salı 16 EEEN 103 lab ↔ CMPE 321, Çarşamba 11 CMPE 411 ↔ CMPE 351 lab, Cuma 16 CMPE 411 lab ↔ BUS 211 lab.)

**Clashless**, öğrencinin **en iyi ders programını en rahat, en kolay ve en hızlı şekilde** kurmasını sağlayan bir web sitesidir (proje sahibinin 5 Aralık 2026 tanımı). Çakışma kontrolü bunun yalnızca bir parçasıdır:
- **Doğru dersler:** alttan kalanlar, müfredatta sırası gelenler, seçmeli paketlerinden uygun olanlar, ön koşullar.
- **Doğru denge:** ders zorluğu ve yükü görünür; kolay/uygun seçmeliler öne çıkar.
- **Rahat hafta:** boş gün, meşgul saatler, öğle arası, kampüse daha az gün.
- **Hız:** birkaç tıkla program; danışman metni, takvim ve resim hazır.

İlk tanım ("çakışmasız program planlayıcı") bu amacın daraltılmış haliydi; ürün kararları bu bütün hedefe göre verilir.

**Neden şimdi / başarı ölçütü:** Proje, 3. sınıf bilgisayar mühendisliği öğrencisinin GitHub'ında CV'sini güçlendirecek özgün bir iş olacak. Başarı:
- Bahar 2026-2027 ders kayıt döneminden önce yayında olması,
- gerçek öğrencilerin (önce sınıf arkadaşları) kullanması — CV'ye "X öğrenci kullandı" yazılabilmesi,
- reponun profesyonel görünmesi (README, testler, CI, canlı demo linki),
- proje sahibinin algoritmayı ve mimariyi mülakatta anlatabilecek düzeyde anlaması.

## 2. Hedefler, hedef olmayanlar, anti-hedefler

**Hedefler (v1)**
- Dönem seç → ders ara (kod veya ad) → sepete ekle.
- Her dersin şubelerini (teori + lab/PS) haftalık tabloda gör.
- **Seçmeden önce uyarı:** sepetteki derslerle çakışan şubeler/saatler, seçilmeden önce işaretlenir ("⚠ CMPE 321.01 ile Salı 16:00'da çakışır").
- **Otomatik program üretici:** sepetteki tüm dersler için çakışmasız tüm şube kombinasyonlarını bul, tercihlere göre sırala.
- Tercihler: boş gün(ler) iste, belirli bir saatten önce ders olmasın, aradaki boşlukları en aza indir, belirli bir şubeyi sabitle/hariç tut.
- **Neden olmuyor açıklaması:** hiç çakışmasız kombinasyon yoksa, hangi derslerin hangi saatte kaçınılmaz çakıştığını göster; "şu dersi çıkarırsan N seçenek çıkıyor" öner.
- SIS'in renkli ders çizelgesine benzeyen haftalık görünüm (kullanıcılar o şablona alışık).
- Planı paylaşılabilir link olarak ver (durum URL'de); tarayıcıda hatırla (localStorage).
- Mobilde de kullanılabilir.

**Hedef olmayanlar (v1'de yok, sonra olabilir)**
- Ön koşul kontrolü / "bu dersi alabilir miyim" (veri ECTS sitesinde var, v2).
- Kontenjan / doluluk bilgisi (herkese açık kaynakta yok).
- SIS'e giriş, SIS'ten otomatik kayıt, tarayıcı eklentisi (v2 adayı).
- Kullanıcı hesabı, sunucu tarafı veritabanı.
- Lisansüstü dersler, yaz okulu.

**Anti-hedefler (çalışsa bile başarısızlık sayılır)**
- Üniversitenin `robots.txt` kısıtını çiğneyen otomatik veri toplama (izin alınmadan).
- Öğrenci şifresi, öğrenci numarası veya kişisel veri toplamak/saklamak.
- Resmi Bilgi aracı gibi görünmek: üniversite logosu kullanılmaz, her sayfada "Resmi değildir, verileri SIS'ten doğrulayın" notu bulunur.
- Yanlış/eskimiş saat göstermek ve bunu belli etmemek: her veri dosyasının "son güncelleme" tarihi arayüzde görünür.

## 3. Kısıtlar

- **Veri kaynağı:** `https://ects.bilgi.edu.tr/Course/Schedule?catalog_courseId=…` sayfaları herkese açık; her dersin tüm şubelerini (`01`, `01/0101`, `02`, `02/0201` …), gün/saat, derslik, hoca bilgisiyle haftalık tabloda gösteriyor. Ayrıca kısıt/ön koşul ve geçmiş dönemler de var.
- **`robots.txt`:** `Disallow: /Course/`, `/Department/`, `/Elective/`. Bu nedenle izin alınana kadar bot/crawler ile toplu çekim yapılmaz.
- Saatler SIS'te **saatlik bloklar** halinde (örn. `Wed 09 10 11` = Çarşamba 09:00–11:50). Gün 09:00–22:00 arası, Pazartesi–Pazar. "Online" satırı olan (saatsiz) şubeler olabilir.
- **Şube yapısı:** `XX` teori şubesi; `XX/XXYY` o teori şubesine bağlı lab/PS şubesi (örn. `02/0201` → `02`'nin labı). Gözlem: kayıtlı programdaki tüm lab şubeleri kendi teori şubesiyle eşleşiyor.
- Kodu geliştirici yazar; proje sahibi veriyi getirir, test eder, arkadaşlarına dağıtır ve her adımın kısa açıklamasını alır.
- Bütçe: sıfır (ücretsiz barındırma).
- Bahar dönemi ders programının ECTS'de ne zaman yayınlandığı henüz bilinmiyor; v1 Güz 2026 verisiyle geliştirilip test edilir, Bahar verisi yayınlanınca eklenir.

## 4. Yaklaşımlar

**Ürün şekli**
- **A) Bağımsız web sitesi — SEÇİLDİ.** Veri önceden hazırlanır, öğrenci giriş yapmadan kullanır. Paylaşması kolay, güven sorunu yok, SIS değişikliklerinden etkilenmez. Eksisi: kontenjan gibi anlık veri yok.
- **B) SIS üzerinde çalışan tarayıcı eklentisi.** Derde en doğrudan çözüm ama SIS arayüzü değişince bozulur, öğrenciler hesaplarına eklenti kurmaya çekinir, kurallara takılma riski. v2 adayı.

**Veri toplama**
- **Elle, sayfa sayfa dışa aktarma (bookmarklet) — SEÇİLDİ (başlangıç).** Proje sahibi ders sayfasını tarayıcıda normal şekilde açar, yer imi düğmesine tıklar; sayfadaki şubeler JSON olarak kopyalanır/indirilir. İnsan gezinmesi, bot değil. Dönemde bir kez, ~40–60 ders.
- **İzinli otomatik çekim — HEDEF.** Proje sahibi bölüme/Bilgi İşlem'e izin veya toplu veri dosyası için yazar. İzin gelirse aynı ayrıştırıcıyı kullanan, nazik (yavaş, önbellekli) bir script ve zamanlanmış GitHub Action eklenir.
- **İzinsiz scraper — REDDEDİLDİ** (`robots.txt`, etik, kamuya açık repoda kötü görüntü).

**Kullanıcı açısından her iki durumda da süreç otomatiktir:** öğrenci siteyi açar, o dönemin verisi hazırdır. Elle yapılan kısım yalnızca dönem başında veri güncellemesidir.

## 5. Kararlaştırılan teknik yapı (geliştiricinin seçimi, proje sahibi teknolojiyi geliştiriciye bıraktı)

- **Vite + React + TypeScript**, Tailwind CSS. Tamamen statik site, sunucu yok.
- **Barındırma:** Vercel (ücretsiz), GitHub'a push → otomatik yayın.
- **Çözücü (solver):** saf TypeScript modülü, UI'dan bağımsız; tarayıcıda bir Web Worker içinde çalışır ki arayüz donmasın.
  - Zaman temsili: gün başına saat bit maskesi (7 gün × 14 saat).
  - Her ders için "seçenek" = bir teori şubesi + (varsa) ona bağlı bir lab şubesi. Seçenekleri önceden birleşik maskeye çevir.
  - Geri izleme (backtracking): en az seçeneği olan dersten başla; maske çakışınca buda; tercih ihlallerini (boş gün, erken saat) erken buda.
  - Puanlama: boşluk saati, ilk dersin saati, kampüste geçen gün sayısı vb. ağırlıklı toplam; en iyi N (örn. 200) sonuç tutulur.
  - Çözüm yoksa: çakışma grafiğinden kaçınılmaz çakışan ders çiftlerini bul, tek ders çıkarıldığında çözüm sayısını hesaplayıp öner.
- **Veri:** dönem başına bir JSON dosyası, repoda (`public/data/2026-1.json` gibi), şeması TypeScript tipiyle ve çalışma anında doğrulayıcıyla (zod) tanımlı. İçerik: ders kodu, ad, kredi (AKTS), şubeler (kod, üst şube, oturumlar: gün + saat listesi + derslik + hoca), kaynak URL, güncelleme tarihi.
- **Bookmarklet / dışa aktarıcı:** ECTS ders programı sayfasının DOM'unu ayrıştırıp yukarıdaki şemaya çeviren küçük JS. Ayrıştırma mantığı ayrı bir modülde ve kaydedilmiş örnek HTML üzerinde test edilir; aynı modül ileride izinli otomatik çekimde de kullanılır.
- **Birleştirme scripti:** bookmarklet'ten gelen ders JSON'larını tek dönem dosyasında birleştiren, tutarlılık kontrolü yapan (lab'ın üst şubesi var mı, saat aralığı geçerli mi) küçük Node scripti.
- **Kalite:** Vitest birim testleri (çözücü, ayrıştırıcı, puanlama), Playwright ile birkaç uçtan uca senaryo, ESLint + Prettier, GitHub Actions'ta her PR'da test + build.
- **README:** canlı demo linki, ekran görüntüsü/GIF, problemin hikâyesi, algoritmanın kısa açıklaması, veri etiği notu.
- Arayüz Türkçe; İngilizce dil seçeneği v1'de opsiyonel (değişim öğrencileri için iyi olur, builder'a bırakıldı).

## 6. Netleşen noktalar (gözden geçirme sonrası)

- **Takvim (akademik takvimden):** Bahar 2026-2027 ders kayıtları **18–22 Ocak 2027**, ekle/bırak 1–3 Şubat. Hedef: kullanılabilir v1 **10 Ocak 2027**'de yayında. Öncelik sırası: veri + çözücü + seçmeden önce uyarı + haftalık görünüm → tercihler → "neden olmuyor" açıklaması → paylaşım linki → Playwright testleri. Son ikisi gerekirse kayıttan sonraya kalabilir.
- **Kapsam (geliştiricinin kararı):** v1 = Bilgisayar Mühendisliği müfredatındaki tüm dersler + CMPE öğrencilerinin sık aldığı bölüm dışı dersler (MATH, PHYS, EEEN, BUS, seçmeli havuzları). Arama yalnızca dosyadaki derslerde çalışır; arayüzde "Şu an CMPE odaklı" notu. Diğer bölümler talep gelirse eklenir; bu yüzden dışa aktarıcı ve birleştirme scripti ders başına bağımsız çalışır, ölçeklenir.
- **ECTS sayfa yapısı (gözlemlendi, 4 Aralık 2026):** Her `Course/Schedule?catalog_courseId=…` sayfası **tek bir akademik yıl/dönem** gösterir; üstte geçmiş dönem linkleri (`2026/1`, `2025/1` …, her biri farklı `catalog_courseId` + `contextId`), "All Sections" ve şube filtreleri (`01`, `01/0101` …) vardır. "All Sections" görünümünde satırlar saat (09:00–22:00), sütunlar Pazartesi–Pazar; hücrede `CMPE 351.02 / S-E1 305 / Ad Soyad`. Tablonun altında saatsiz şubeler için "Online" satırı var. Başlıkta ders kodu/adı, AKTS, verildiği dönem, dil, "Kısıt" ve "Özel Koşul" (ön koşul) alanları bulunur. Dönem kimliği: akademik yıl + `Semester` (1 = Güz, 2 = Bahar). Ayrıştırıcı testleri için örnek HTML'ler, proje sahibi ya da geliştiricinin tarayıcıda insan gezinmesiyle kaydettiği birkaç sayfadan (online şubeli, çok lablı, labsız, çok hocalı) alınır.
- **Kullanım ölçümü (geliştiricinin kararı):** Vercel Web Analytics (çerezsiz, kişisel veri yok) ile sayfa ziyareti ve "program oluşturuldu" olayı sayılır. Gizlilik notunda belirtilir.
- **Çakışma kuralı (proje sahibinden):** Bilgi'de çakışmalı kayıt çok sınırlı ölçüde, danışman onayıyla mümkün (genelde en fazla 1 ders). Programı danışman onaylar veya reddeder. Ayrıca sistem, kalınan (alttan) dersin alınmasını zorunlu tutuyor. Bu yüzden kararı araç vermez, kullanıcı verir:
  - Varsayılan: yalnızca çakışmasız programlar.
  - Çakışmasız sonuç yoksa (ya da kullanıcı isterse) **"çakışmaya izin ver" modu**: kullanıcı en fazla kaç saat/kaç ders çakışabileceğini seçer, çözücü toplam çakışma saatini en aza indirir ve çakışmaları kırmızıyla, danışmana götürülecek şekilde açıkça gösterir.
  - Her ders **"zorunlu" (örn. alttan, kalınan ders)** ya da **"isteğe bağlı"** işaretlenebilir. Tam program mümkün değilse çözücü önce isteğe bağlı derslerden birini bırakmayı önerir ("CMPE 4xx'i bırakırsan 6 çakışmasız program var").
- **Teori–lab bağı (proje sahibinden):** Normalde lab/PS yalnızca kendi teori şubesinden alınır (`02` → `02/02xx`), çünkü kontenjanlar şubeye bağlı. Hocaların onayıyla istisna olabiliyor. Varsayılan: sadece kendi labı. Ders bazında gelişmiş bir seçenek: "başka şubenin labına izin ver (hoca onayı gerekir)". Bunu seçince çözücü tüm labları dener ve sonuçta bu durumu işaretler. Bir dersin hem lab hem PS şubesi varsa her biri ayrı bir grup olarak, kendi teori şubesine bağlı seçilir.

## 7. Ders zorluğu (eklenti, 4 Aralık 2026)

**Neden:** Öğrenciler program kurarken kolay/zor dengesini de arıyor. Proje sahibi, ilk puanlamanın eldeki verilerden yapılmasını, öğrenci puanlarının sonra eklenmesini istedi.

**v1 — Tahmini zorluk (1–10), okulun yayınladığı verilerden:** ECTS ders detay sayfası (`/Course/Detail?catalog_courseId=…`) herkese açık olarak şunları veriyor: AKTS, teori+uygulama saati, ders yılı, **ders yükü (saat)**, **değerlendirme dağılımı** (örn. CMPE 351: Proje 1 adet %50, Ara Sınav %25, Dönem Sonu %25), ön koşullar, müfredat haritası seviyesi, haftalık konular.
- **Puanlamayı geliştirici müfredatı okuyarak yapar** (proje sahibinin isteği). Her ders için haftalık konular, kaynaklar, ön koşullar, ders yılı, ders yükü ve değerlendirme dağılımı okunur. **Değerlendirme kalemi başına ayrı puan** verilir (1–10):
  - **Ara sınav zorluğu:** ara sınav haftasına kadarki konuların zorluğu ve soyutluğu.
  - **Final zorluğu:** ara sınavdan sonraki konular. Final kümülatifse tüm konular, ayrıca sınavın ağırlığı.
  - Varsa **proje / ödev / lab zorluğu:** iş miktarı ve teknik derinlik.
  - Her puanın yanında 1–2 cümlelik gerekçe (örn. "İlk 7 hafta temel arz-talep ve grafik okuma; düzenli çalışana kolay").
- **Genel zorluk** = kalem puanlarının değerlendirme yüzdeleriyle ağırlıklı ortalaması × 0.8 + ders yükü yüzdeliğinden gelen yoğunluk puanı × 0.2 (1–10, tek ondalık).
- Bu tahminler sınavın gerçek zorluğunu değil, **müfredattaki konuların zorluğunu** yansıtır. Asıl sınav zorluğu hocaya göre değişir, bu yüzden v2'deki öğrenci puanları önemlidir.
- Puanlar kod tarafından üretilmez. geliştirici oturum içinde, her dönem bir kez `data-raw/<term>/difficulty.json` dosyasına yazar. Proje sahibi gözden geçirir ("EC 101 kolay olmalı" gibi). Tutarlılık için aynı ölçek tanımı (`docs/zorluk-olcegi.md`: 1–2 çok kolay … 9–10 bölümün en zorları, her seviyeye örnek ders) her puanlamada kullanılır.
- Otomatik etiketler (veriden): "Proje ağırlıklı" (proje ≥ %40), "Sınav ağırlıklı" (sınavlar ≥ %70), "Lab'lı", "Yoğun" (yük yüzdeliği ≥ 0.75), "Ön koşul: X".
- Arayüzde **"Zorluk 7.2/10 · Ara sınav 6 · Final 8 · Proje 7"** gösterilir. Tıklayınca gerekçeler ve "Müfredata dayalı tahmindir, öğrenci görüşü değildir" notu çıkar.
- **Dönem yükü:** sepetteki derslerin toplam ders yükü ve ortalama tahmini zorluk, her programın yanında gösterilir ("Toplam 812 saat, ortalama zorluk 6.1").
- geliştirici gerçek veriyle ilk sıralamayı çıkarır, tutarsız görünenleri (örn. kolay bilinen bir dersin üstte çıkması) proje sahibine gösterir, ağırlıklar birlikte ayarlanır.

**v2 — Öğrenci puanları (kayıt döneminden sonra):** Ders (hoca değil) 10 üzerinden ve etiketlerle puanlanır. Anonimdir, kişi başı tek puan, en az 5 puan gelmeden gösterilmez. Öğrenciler de ara sınav / final / proje için ayrı puan verebilir. Gösterilen değer, tahmini puanı 5 öğrenci puanı ağırlığında başlangıç değeri sayan ağırlıklı ortalamadır (Bayes ortalaması). Puan geldikçe öğrenci görüşü baskın hale gelir. Sunucu/veritabanı seçimi ve kötüye kullanım koruması v2 tasarımında ele alınacak.

**Veri toplama etkisi:** Her ders için program sayfasına ek olarak detay sayfası da bookmarklet ile alınır (aynı insan tetiklemeli yöntem).

## 8. Öğrenci durumu ve seçmeli paketleri (eklenti, 4 Aralık 2026 — Ocak sürümünde)

**Neden:** Öğrencinin geçtiği ve tekrar alamayacağı dersleri görmesi anlamsız. Kaldığı dersleri alması zorunlu. Seçmeli paketleri de öğrencinin müfredatına göre ne alabileceğini belirliyor.

**Kaynak — SIS "Mevcut Müfredat" sayfası (öğrenci yapıştırır):** Öğrenci sayfada Ctrl+A, Ctrl+C yapar ve sitedeki kutuya yapıştırır. Metin **yalnızca öğrencinin tarayıcısında** ayrıştırılır. Sunucuya gönderilmez, paylaşım linkine girmez. "Bu cihazda hatırla" seçilirse localStorage'da tutulur, "Verilerimi sil" düğmesi vardır. Gözlenen biçim:
```
1. YIL / GÜZ
DERS	KR.	SON KAYIT	SEÇILEN	DURUM
CMPE 100	6	2024/Güz	CMPE 100	C-		
EEEN 103	6	2026/Güz	EEEN 103	IP	[2025/1 EEEN 103(F)]	Kayıt[Repeat]
CMPE Fakülte Listesi	5	2026/Güz	CMPE 411	IP		Kayıt
3. YIL / BAHAR
CMPE 302	5				Uygun değil	
CMPE Fakülte Listesi	5					
```
Satır: müfredat kalemi (ders kodu ya da seçmeli liste adı), kredi, son kayıt dönemi, seçilen ders, durum (harf notu / IP), not sütunu (önceki deneme, `Packet[…]`, `Uygun değil`), kayıt sütunu.

**Kurallar (proje sahibinden):**
- **A, A-, B+, B, B-, C+, C** → geçti, tekrar alınamaz. Aramada ve önerilerde **gizlenir**.
- **C-, D+, D** → geçti ama tekrar alınabilir. Listede kalır, "Notunu yükseltmek için tekrar alınabilir" etiketi alır.
- **F** (ve FF/FX/NA gibi başarısız notlar) → kaldı. Bir sonraki dönem sepete **otomatik "zorunlu (alttan)"** olarak eklenir.
- **IP** → bu dönem alınıyor. "Devam ediyor" olarak gösterilir, önerilmez.
- **"Uygun değil"** → SIS'in kendi uygunluk işareti (anlamı tam doğrulanmadı, muhtemelen "bu kayıt döneminde alınamaz"). Ders gizlenmez, "SIS uygun değil diyor" uyarısı gösterilir.
- **Ön koşul uyarısı:** Dersin ön koşul ifadesi (ECTS "Özel Koşul" ya da "Ön Koşullar" satırı) mantık ifadesi olarak değerlendirilir: "( MATH 217 veya MATH 259 veya MATH 292 ) ve MATH 240". Öğrencinin geçtiği (F dışı harf notu) ya da IP olan dersler karşılanmış sayılır. Yalnızca eksik parça uyarılır: "Ön koşul MATH 240 ders durumunda görünmüyor". Uyarıdır, engel değildir.
- Hepsi öneri ve uyarıdır. Son karar SIS ve danışmandadır, sayfada da böyle yazar.

**"Benim durumum" paneli:**
- Kaldığı dersler: otomatik eklendi.
- **Müfredata göre bu dönem:** öğrencinin dönemine kadar olan ve henüz geçilmemiş zorunlu dersler, bu dönem açıksa önerilir.
- **Seçmeli boşlukları:** müfredattaki her boş seçmeli kalemi ("CMPE Fakülte Listesi (5 kr)") için o listede olup bu dönem açılan, öğrencinin geçmediği dersler, zorluk puanlarıyla listelenir. "Tüm Seçmeli Dersler Listesi" kalemi için dönem verisindeki tüm dersler (müfredat dersleri hariç) uygundur.

**Kaynak — seçmeli listeleri (ECTS, herkese açık):** `/Elective?ContextId=…&CycleNo=1&Id=200` CMPE listelerini (CMPE Bölüm Listesi, CMPE Fakülte Listesi, CMPE Disiplinlerarası Fakülte Seçmelisi), "Genel Eğitim Listeleri" GE listelerini verir. Liste sayfası `/Elective/Detail?catalog_electiveId=…`, sayfalı (örn. 35 sonuç, sayfa başına ~30) ve "Verildiği dönem" filtresi var. Bookmarklet bu sayfada liste adını ve ders kodlarını dışa aktarır, birleştirme scripti sayfaları birleştirir.

**Veri hacmi notu:** Seçmeliler kapsama girince elle toplanacak sayfa sayısı artıyor (CMPE + GE seçmelileri, Bahar için tahminen 100+ sayfa). Bu yüzden Bilgi İşlem/bölümden toplu veri veya otomatik çekim izni istemek artık öncelikli. Proje sahibi bu e-postayı hemen gönderir, taslağı geliştirici hazırlar.

## 9. Builder'a bırakılanlar

- Arayüzün görsel tasarımı (SIS çizelgesine benzeyen haftalık tablo şartıyla).
- Puanlama ağırlıklarının varsayılan değerleri.
- Dosya/klasör düzeni, bileşen yapısı.
- Paylaşım linkinin kodlama biçimi.
- Proje sahibine her adımda anlatılacak "bu ne işe yarıyor" notlarının biçimi (commit mesajları, `docs/` altında kısa notlar vb.).

## 10. Kapsam değişikliği: tüm fakülteler ve bölümler (4 Aralık 2026)

Proje sahibi: Ocak sürümü yalnızca mühendislik için değil, **tüm fakülteler ve tüm lisans bölümleri** için hazır olacak. Bu, §6'daki "CMPE odaklı" kapsam kararının yerine geçer. Proje adı **Clashless** (GitHub reposu: `Clashless`).

**Etkisi:**
- Veri hacmi birkaç bin sayfaya çıkıyor: tüm derslerin program ve detay sayfaları, tüm bölümlerin seçmeli listeleri. Tek kişinin bookmarklet ile elle toplaması Ocak'a yetişmez.
- **Birincil yol — izin:** Proje sahibi Bilgi İşlem'e ve bölüme hemen yazar (taslak proje dışında, proje sahibinin kişisel klasöründe): toplu veri dosyası ya da yavaş, önbellekli otomatik çekim izni. İzin gelirse aynı ayrıştırıcıları kullanan `tools/fetch-term.ts` yazılır: istekler arası en az 2 sn, `User-Agent` içinde proje adı ve repo linki, dönem başına bir kez çalışır.
- **Yedek yol — topluluk:** İzin gelmezse her bölümden gönüllü öğrenciler kendi bölümlerinin sayfalarını bookmarklet ile dışa aktarır ve JSON dosyalarını gönderir (GitHub PR ya da sitedeki "veri gönder" yönergesi). Her bölüm yaklaşık 40–80 sayfa. README'de "Bölümünü ekle" rehberi olur. Bu hikâye CV için de değerli (topluluk katkılı veri).
- **Ocak hedefi:** Arayüz, çözücü ve öğrenci durumu tüm bölümler için çalışır (kod bölümden bağımsız). Yayın anında hangi bölümlerin verisi varsa site o bölümleri gösterir, olmayanlar için "Bu bölümün verisi henüz yok, eklemek için…" mesajı çıkar.
- **Zorluk puanları:** geliştirici, verisi gelen her dersin müfredatını okuyup puanlar (§7). Ders sayısı çok artacağı için toplu çalışma yardımcı ajanlarla yapılır, ölçek tanımı (`docs/zorluk-olcegi.md`) tutarlılığı sağlar.
- Arama, bölüm/fakülte filtresi ve öğrencinin bölümünün ("Mevcut Müfredat" yapıştırıldıysa) varsayılan seçimi kazanır.

## 11. Zorluk puanlamasına öğrenci bilgisi (proje sahibinden, 4 Aralık 2026)

- **Dil seçmelileri:** devam zorunlu, ama notlar genelde yüksek ve geçmesi kolay. Puanlamada düşük zorluk (yaklaşık 2–3) verilir. "Devam zorunlu" etiketi eklenir.
- **Genel kural:** Öğrencilerin bilinen deneyimleri (proje sahibinin ve ileride öğrenci puanlarının) müfredattan çıkan tahminin önüne geçer. geliştirici puanlarken `docs/zorluk-olcegi.md`'deki "öğrenci bilgisi" notlarını uygular.
- **Etiket:** "Devam zorunlu" — ECTS detayında değerlendirmede "Katılım/Devam" kalemi varsa, "Gereksinimler ve Politikalar" metninde devam şartı geçiyorsa veya ders bir dil dersiyse.

## 12. Terim ve uygulama notları (4 Aralık 2026)

- **Terim:** Bilgi öğrencileri "şube" yerine **"section"** diyor. Arayüz, hata mesajları ve README "section" kullanır ("Section'lar (5)", "Başka section'ın labına izin ver"). Kod içinde tip adı zaten `Section`.
- **Faz 1 incelemesi sonrası (bağımsız gözden geçirme):** çapraz lab kendi teorisiyle çakışıyorsa seçenek üretilmez. Çözücü dal-sınır yöntemine geçti (her adımda en kısıtlı ders, ileri kontrol, puan alt sınırıyla budama, süre bütçesi). Yer imi dönem kimliğini dosyaya yazar ve tek section filtresi açıksa, dönem okunamazsa ya da hiç section okunamazsa reddeder. Birleştirme başka döneme ait dosyayı reddeder. Gün sütunları tablo başlığındaki colspan'lerden hesaplanır.
- **Açık doğrulamalar (Task 11'de gerçek sayfalarla):** (a) Lab ve PS'in aynı derste ayrı ayrı zorunlu olup olmadığı. Şu an bir teori section'ının tüm alt section'ları tek grup sayılıyor. (b) Online section'lı ve aynı saatte birden çok section'lı gerçek sayfa örnekleri.
- **Önerilen eklenti — yapay zekâ asistanı (proje sahibinden; 4 Aralık 2026: ERTELENDİ, sonra konuşulacak — plana alınmadı):** Sitede öğrencinin sorularını cevaplayan bir asistan. Örnek sorular: "Cuma boş, kolay seçmeli öner", "CMPE 351'in ön koşulu ne?". Statik sitede API anahtarı tutulamayacağı için küçük bir sunucu fonksiyonu (Vercel), dönem verisi üzerinde araç çağrıları, kullanım/harcama sınırı ve kötüye kullanım koruması gerekir. Tasarımı ayrı yapılacak.

## 13. Veri bulguları (4 Aralık 2026)

- **Bahar 2026-2027 ders programı ECTS'de henüz yayında değil** (örn. CMPE 302'de en yeni dönem 2025/2). Bahar verisi yayınlanınca toplanır. Yayın Ocak'a kalırsa 10 Ocak hedefi veri açısından sıkışır. Bu durumda Güz 2026 verisiyle canlı demo hazır tutulur, Bahar verisi yayınlandığı gün eklenir.
- **Ön koşullar gruplu ifade olabiliyor** ve etiket "Özel Koşul" ya da "Ön Koşullar" olabiliyor. Çözüm: `src/student/prereq.ts` ifade ayrıştırıcısı ("ve", "veya"dan önce bağlar; parantez; İngilizce and/or).

## 14. Öğretim üyesi geri bildirimi (5 Aralık 2026) ve uygulanması

**Veri modeli önerileri (uygulandı):**
- **Section türü:** `Section.kind` = `teori` | `lab` | `ps` | `uygulama`. ECTS lab ile PS'i ayırmıyor; ayrılamadığında `uygulama`. Çözücü bir teori section'ının alt section'larını türe göre gruplar ve her gruptan bir tane seçer (lab + PS birlikte gerekiyorsa ikisi de programa girer).
- **Ön koşullar veri hazırlanırken çözümlenir:** `npm run merge` ifadeyi bir kez ayrıştırıp `Course.prereq` (ve/veya ağacı) olarak saklar. Ders kodu içermeyen metin birleştirme sırasında uyarı verir. Site önce hazır ağacı kullanır.
- **Zorluk puanının kaynağı:** veride `difficulty.source = "mufredat-tahmini"` ve dönem düzeyinde `difficultyInfo` (yöntem, kim, tarih). Sitede her zorluk açıklamasında kaynak cümlesi ve `/zorluk.html` açıklama sayfası bulunur.

**Hoca algısı riski:** Section'lar hoca adlarıyla göründüğü için "bu ders zor" yazısı "bu hocanın dersi zor" diye okunabilir. Bu yüzden:
- Zorluk yalnızca **ders** düzeyinde gösterilir. Section satırlarında ve hoca adlarının yanında zorluk yoktur.
- Her zorluk açıklamasında "Ders içeriğinin zorluğudur; hocayı ya da section'ı değerlendirmez" yazar.

**v2 öğrenci puanlama — tasarım ilkeleri (yayından önce bölüm görüşü alınacak):**
- Puanlar **dersi** değerlendirir, hiçbir hocayı ya da section'ı değil. Formda hoca alanı yok, hoca adı geçen yorum yayınlanmaz.
- **Gizlilik eşiği:** sabit 5 puan yetmez. Eşik dersin kayıtlı öğrenci sayısına göre ölçeklenir (örn. en az 10 puan ve kayıtlıların en az %20'si). Puanlar dönem bitince toplu olarak açılır, tek tek zaman damgası gösterilmez. Küçük sınıflarda yalnızca birkaç dönemin birleşik ortalaması görünür.
- **Kişi başı tek oy:** okul e-postasıyla tek kullanımlık kod ile giriş. E-posta açık saklanmaz, yalnızca gizli anahtarlı özeti (HMAC) tutulur, puanla doğrudan bağlanmaz.
- **Yorumlar:** ilk sürümde serbest metin yok, yalnızca hazır etiketler ("proje ağırlıklı", "devam sıkı"). Serbest metin eklenirse yayın öncesi denetim zorunlu olur, hakaret/kişi adı içeren yorum yayınlanmaz. Kaldırma yetkisi ve süreci baştan yazılır (proje sahibi + bölümün belirlediği bir sorumlu).
- **Önkoşul:** bölüm başkanlığının görüşü alınmadan yayına alınmaz.

## 15. Genel inceleme turu (5 Aralık 2026)

Amaç "en iyi programa en kolay ve en hızlı ulaşmak" gözüyle yapılan inceleme ve sonuçları:

- **Örnek dönem** (`demo`, `tools/demo/build-demo.ts`): gerçek veri gelene kadar site boş kalmasın ve
  gösterilebilsin diye uydurma ders saatleri; sayfanın en üstünde "gerçek veri değil" uyarısı, puan kaynağı
  `ornek`. "Örnek öğrenciyle dene" uydurma bir müfredat metni yükler. İlk gerçek dönem birleştirilince listeden çıkar.
- **Zorluk kaynağı her zaman görünür** (öğretim üyesi uyarısı): her puanın altında tıklamadan görünen not
  "Ders müfredatından tahmin; hocayı ya da section'ı değerlendirmez, öğrenci görüşü değildir." İzin e-postası
  bu cümleyi birebir alıntılar (`DIFFICULTY_NOTE`).
- **Program özeti** (gün, boşluk, saat aralığı, AKTS), **sığma göstergesi** (arama ve seçmeli önerilerinde
  gösterilen programa sığar/çakışır; sığanlar önce), **hoca adıyla arama**, **Enter ile ekleme**.
- **Kayıt günü:** SIS kayıt listesi kopyalama, "Bu programı kilitle", ← / → ile gezinme, sepeti temizle ve geri al,
  sepette AKTS toplamı, yazdırma görünümü.
- **Sağlamlık:** hata sınırı (kayıtlı verileri sıfırlama), worker bir kez yeniden denenir, `messageerror`
  yakalanır, eşzamanlı hesaplama hatası uygulamayı düşürmez, yeni sürüm bildirimi; çözücüde ikinci geçiş alt
  sınırı (M2), bırakma seviyesinde süre dolarsa daha fazla ders bırakılmaz (M3), açıklama aramalarına ortak bütçe (M4).
- **Takvim:** resmi tatiller `term.holidays` → EXDATE (`npm run merge -- --holidays …`), çakışmayan UID,
  takvim adı (M7). **Erişilebilirlik:** kopyalama duyuruları, PNG hatasında `role="alert"`, öneri düğmelerinde
  "zorluk X/10, programına sığar" etiketi (M14).
- **Yayın:** `vercel.json` güvenlik başlıkları (CSP, nosniff, referrer, permissions), veri için `no-cache`,
  derlenmiş dosyalar için uzun önbellek; Dependabot; paylaşım önizleme etiketleri (Open Graph).

## 16. Telefonda rahat kullanım (5 Aralık 2026, proje sahibinin isteği)

"Telefondan da çok rahat kullanılabilsin." İncelemede telefonda sonuçların ~3 ekran aşağıda kaldığı ve tablo
hücrelerinin kesildiği görüldü. Yapılanlar: alt gezinme çubuğu (Dersler/Tercihler/Program, program sayısıyla),
telefonda varsayılan gün gün liste (tablo seçilebilir), bloğa dokununca ayrıntı, yatay kaydırmayla program
değiştirme (dikey kaydırma sayfayı kaydırır), telefonda kapalı başlayan ve özet gösteren tercihler, dokunmatik
ekranda en az 44 px dokunma alanı, arama kutusunun klavye açılınca üste kayması, cihazın paylaşım menüsü,
1080×1920 dikey resim, PNG uygulama simgeleri (192/512/maskable/Apple) ve yükleme ipucu. Playwright'ta telefon
(Pixel 7) ve 320 px projeleri bu davranışları gerçek dokunma olaylarıyla sınar.

## 17. 50 maddelik inceleme: B–E grupları (5 Aralık 2026)

Proje sahibi kararı geliştiriciye bıraktı ("patron sensin, en son kontrol et"). Yapılanlar:

- **B (en iyi programa hızlı ulaşma):** sıralama (en az gün / en az boşluk / en geç başlayan), favori ve
  karşılaştırma tablosu, aynı gün molasız kampüs değişikliği uyarısı (derslik önekinden: "S-", "K-"), gün başına
  ders saati, hızlı tercih düğmeleri, kişisel AKTS sınırı, section listesinde derslik ve hoca, ağır dönem
  ipucu, plan yükleme/silmede geri al. Program özetinde dönemlik AKTS iş yükü yerine **haftalık ders saati**
  (proje sahibinin isteği: her ders saati 1 saat).
- **Bölümünü seç:** `term.programs` (ECTS bölüm müfredatı; şimdilik `data-raw/<dönem>/programs.json`). Dönem kutusu
  bölüm seçilmeden kapalı, seçenekler bölümün uzunluğuna göre. Not bilinmediği için gizleme/alttan yok.
- **C (kayıt günü):** kayıt günü modu (büyük yazı, kodu kopyala, "dolarsa" alternatif takımları, QR ile telefona
  aktar, kısa rehber), kayıt geri sayımı (`term.registration`, `--kayit`).
- **D (veri):** ders ayrıntı kartı (not dağılımı, devam şartı, haftalık konular, ön koşul, geçince açılanlar),
  müfredat kredi ilerlemesi, aramada bölüm kodu süzgeci, birleştirmede derslik/hoca tutarlılık uyarıları.
- **E (kalite):** axe erişilebilirlik denetimi (masaüstü + telefon; bulunan kontrast ve etiket sorunları
  düzeltildi), 1500 derslik hız testi. Paket ölçüldü (97 KB sıkıştırılmış); zod'u ayırmak paylaşım linki
  çözümünü eşzamansız yapacağından yapılmadı.
- **Bekleyen / yapılmayan:** çift anadal ve yandal sayfası örneği (proje sahibi getirecek), ECTS bölüm müfredatı
  sayfası için yer imi ayrıştırıcısı (gerçek sayfa örneği gerekli), hata bildirme ve geri bildirim formu (dış
  servis ve iletişim adresi kararı gerekli), kendi alan adı (ücretli), İngilizce arayüz, Lighthouse CI.

## 18. Seçmeli kuralları (proje sahibinden, 5 Aralık 2026)

- Her dönemin seçmeli kaleminden yalnız **bir** ders seçilir. Aynı liste (ör. "CMPE Fakülte Listesi") birden çok
  dönemde varsa her kalem ayrı bir haktır. Arayüz sepetteki dersleri kalemlere birer birer yerleştirir
  (`assignSlots`); dolu kalemde diğer seçenekler "ile değiştir" olur.
- Seçmeliden kalan öğrenci **aynı dersi almak zorunda değildir**: kalınan seçmeli "alttan" zorunlu eklenmez,
  kalemi yeniden açılır (kalınan ders de seçenekler arasındadır). Zorunlu "alttan" yalnızca müfredatın zorunlu
  satırlarındaki F'lerdir (`requiredRetakes`).
- Not yükseltmek için de aynı seçmeli şart değildir: C-/D+/D ile geçilen seçmelinin kalemi "Not yükseltmek
  istersen (isteğe bağlı)" altında listedeki derslerle gösterilir.

## 19. SIS kayıt akışı ve paketler (proje sahibinden, 5 Aralık 2026)

SIS önce alttan dersleri aldırır, sonra dönemin derslerini **paket** halinde sunar; öğrenci uygun paketi seçer.
Çakışma çoksa geri dönüp alttan dersin section'ını değiştirip tekrar dener. Sistem çok yoğunken bu döngü
zaman kaybettirir ve bu arada seçmeliler dolar. Projenin çıkış noktası burasıdır.

- Yapılan: kayıt günü modu SIS sırasıyla gösterir: 1. alttan dersler, 2. dönem dersleri (paket), 3. seçmeliler;
  her derste programın geri kalanını bozmayan "dolarsa" alternatifi hazırdır. Böylece deneme-yanılma kayıttan
  önce Clashless'ta yapılır.
- Bekleyen: paketlerin veri olarak modellenmesi (paket = dönemin zorunlu derslerinin sabit section takımı mı?).
  SIS'teki paket seçim ekranından bir örnek gerekiyor; gelince çözücü serbest section seçimi yerine o dönemin
  paketlerinden birini seçecek, alttan ve seçmeli dersler pakete göre yerleşecek.
