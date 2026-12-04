# Çakışmasın — Bilgi öğrencileri için ders programı planlayıcı

*Tasarım belgesi · 4 Aralık 2026 · Durum: onay bekliyor*

## 1. Amaç ve neden

İstanbul Bilgi Üniversitesi'nde ders seçimi SIS üzerinden yapılıyor. SIS çakışmayı **ancak ders seçildikten sonra** (kırmızıyla) gösteriyor; seçmeden önce "bu şubeyi alırsan şununla çakışır" demiyor. Alttan/üstten ders alan öğrenciler uygun şube kombinasyonunu elle, deneme-yanılmayla arıyor. (Örnek: proje sahibinin 2026 Güz programında 4 çakışma var: Salı 10–11 EEEN 103 ↔ CMPE 331, Salı 16 EEEN 103 lab ↔ CMPE 321, Çarşamba 11 CMPE 411 ↔ CMPE 351 lab, Cuma 16 CMPE 411 lab ↔ BUS 211 lab.)

**Çakışmasın**, öğrencinin almak istediği dersleri seçtiği, seçmeden önce çakışmaları gösteren ve tüm çakışmasız program seçeneklerini tercihlere göre sıralayıp listeleyen bir web sitesidir.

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
- Kodu Claude yazar; proje sahibi veriyi getirir, test eder, arkadaşlarına dağıtır ve her adımın kısa açıklamasını alır.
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

## 5. Kararlaştırılan teknik yapı (Claude'un seçimi, proje sahibi teknolojiyi Claude'a bıraktı)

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
- **Kapsam (Claude'un kararı):** v1 = Bilgisayar Mühendisliği müfredatındaki tüm dersler + CMPE öğrencilerinin sık aldığı bölüm dışı dersler (MATH, PHYS, EEEN, BUS, seçmeli havuzları). Arama yalnızca dosyadaki derslerde çalışır; arayüzde "Şu an CMPE odaklı" notu. Diğer bölümler talep gelirse eklenir; bu yüzden dışa aktarıcı ve birleştirme scripti ders başına bağımsız çalışır, ölçeklenir.
- **ECTS sayfa yapısı (gözlemlendi, 4 Aralık 2026):** Her `Course/Schedule?catalog_courseId=…` sayfası **tek bir akademik yıl/dönem** gösterir; üstte geçmiş dönem linkleri (`2026/1`, `2025/1` …, her biri farklı `catalog_courseId` + `contextId`), "All Sections" ve şube filtreleri (`01`, `01/0101` …) vardır. "All Sections" görünümünde satırlar saat (09:00–22:00), sütunlar Pazartesi–Pazar; hücrede `CMPE 351.02 / S-E1 305 / Mehmet Ali Bayram`. Tablonun altında saatsiz şubeler için "Online" satırı var. Başlıkta ders kodu/adı, AKTS, verildiği dönem, dil, "Kısıt" ve "Özel Koşul" (ön koşul) alanları bulunur. Dönem kimliği: akademik yıl + `Semester` (1 = Güz, 2 = Bahar). Ayrıştırıcı testleri için örnek HTML'ler, proje sahibi ya da Claude'un tarayıcıda insan gezinmesiyle kaydettiği birkaç sayfadan (online şubeli, çok lablı, labsız, çok hocalı) alınır.
- **Kullanım ölçümü (Claude'un kararı):** Vercel Web Analytics (çerezsiz, kişisel veri yok) ile sayfa ziyareti ve "program oluşturuldu" olayı sayılır. Gizlilik notunda belirtilir.
- **Çakışma kuralı (proje sahibinden):** Bilgi'de çakışmalı kayıt çok sınırlı ölçüde, danışman onayıyla mümkün (genelde en fazla 1 ders). Programı danışman onaylar veya reddeder. Ayrıca sistem, kalınan (alttan) dersin alınmasını zorunlu tutuyor. Bu yüzden kararı araç vermez, kullanıcı verir:
  - Varsayılan: yalnızca çakışmasız programlar.
  - Çakışmasız sonuç yoksa (ya da kullanıcı isterse) **"çakışmaya izin ver" modu**: kullanıcı en fazla kaç saat/kaç ders çakışabileceğini seçer, çözücü toplam çakışma saatini en aza indirir ve çakışmaları kırmızıyla, danışmana götürülecek şekilde açıkça gösterir.
  - Her ders **"zorunlu" (örn. alttan, kalınan ders)** ya da **"isteğe bağlı"** işaretlenebilir. Tam program mümkün değilse çözücü önce isteğe bağlı derslerden birini bırakmayı önerir ("CMPE 4xx'i bırakırsan 6 çakışmasız program var").
- **Teori–lab bağı (proje sahibinden):** Normalde lab/PS yalnızca kendi teori şubesinden alınır (`02` → `02/02xx`), çünkü kontenjanlar şubeye bağlı. Hocaların onayıyla istisna olabiliyor. Varsayılan: sadece kendi labı. Ders bazında gelişmiş bir seçenek: "başka şubenin labına izin ver (hoca onayı gerekir)". Bunu seçince çözücü tüm labları dener ve sonuçta bu durumu işaretler. Bir dersin hem lab hem PS şubesi varsa her biri ayrı bir grup olarak, kendi teori şubesine bağlı seçilir.

## 7. Ders zorluğu (eklenti, 4 Aralık 2026)

**Neden:** Öğrenciler program kurarken kolay/zor dengesini de arıyor. Proje sahibi, ilk puanlamanın eldeki verilerden yapılmasını, öğrenci puanlarının sonra eklenmesini istedi.

**v1 — Tahmini zorluk (1–10), okulun yayınladığı verilerden:** ECTS ders detay sayfası (`/Course/Detail?catalog_courseId=…`) herkese açık olarak şunları veriyor: AKTS, teori+uygulama saati, ders yılı, **ders yükü (saat)**, **değerlendirme dağılımı** (örn. CMPE 351: Proje 1 adet %50, Ara Sınav %25, Dönem Sonu %25), ön koşullar, müfredat haritası seviyesi, haftalık konular.
- **Puanlamayı Claude müfredatı okuyarak yapar** (proje sahibinin isteği). Her ders için haftalık konular, kaynaklar, ön koşullar, ders yılı, ders yükü ve değerlendirme dağılımı okunur. **Değerlendirme kalemi başına ayrı puan** verilir (1–10):
  - **Ara sınav zorluğu:** ara sınav haftasına kadarki konuların zorluğu ve soyutluğu.
  - **Final zorluğu:** ara sınavdan sonraki konular. Final kümülatifse tüm konular, ayrıca sınavın ağırlığı.
  - Varsa **proje / ödev / lab zorluğu:** iş miktarı ve teknik derinlik.
  - Her puanın yanında 1–2 cümlelik gerekçe (örn. "İlk 7 hafta temel arz-talep ve grafik okuma; düzenli çalışana kolay").
- **Genel zorluk** = kalem puanlarının değerlendirme yüzdeleriyle ağırlıklı ortalaması × 0.8 + ders yükü yüzdeliğinden gelen yoğunluk puanı × 0.2 (1–10, tek ondalık).
- Bu tahminler sınavın gerçek zorluğunu değil, **müfredattaki konuların zorluğunu** yansıtır. Asıl sınav zorluğu hocaya göre değişir, bu yüzden v2'deki öğrenci puanları önemlidir.
- Puanlar kod tarafından üretilmez. Claude oturum içinde, her dönem bir kez `data-raw/<term>/difficulty.json` dosyasına yazar. Proje sahibi gözden geçirir ("EC 101 kolay olmalı" gibi). Tutarlılık için aynı ölçek tanımı (`docs/zorluk-olcegi.md`: 1–2 çok kolay … 9–10 bölümün en zorları, her seviyeye örnek ders) her puanlamada kullanılır.
- Otomatik etiketler (veriden): "Proje ağırlıklı" (proje ≥ %40), "Sınav ağırlıklı" (sınavlar ≥ %70), "Lab'lı", "Yoğun" (yük yüzdeliği ≥ 0.75), "Ön koşul: X".
- Arayüzde **"Zorluk 7.2/10 · Ara sınav 6 · Final 8 · Proje 7"** gösterilir. Tıklayınca gerekçeler ve "Müfredata dayalı tahmindir, öğrenci görüşü değildir" notu çıkar.
- **Dönem yükü:** sepetteki derslerin toplam ders yükü ve ortalama tahmini zorluk, her programın yanında gösterilir ("Toplam 812 saat, ortalama zorluk 6.1").
- Claude gerçek veriyle ilk sıralamayı çıkarır, tutarsız görünenleri (örn. kolay bilinen bir dersin üstte çıkması) proje sahibine gösterir, ağırlıklar birlikte ayarlanır.

**v2 — Öğrenci puanları (kayıt döneminden sonra):** Ders (hoca değil) 10 üzerinden ve etiketlerle puanlanır. Anonimdir, kişi başı tek puan, en az 5 puan gelmeden gösterilmez. Öğrenciler de ara sınav / final / proje için ayrı puan verebilir. Gösterilen değer, tahmini puanı 5 öğrenci puanı ağırlığında başlangıç değeri sayan ağırlıklı ortalamadır (Bayes ortalaması). Puan geldikçe öğrenci görüşü baskın hale gelir. Sunucu/veritabanı seçimi ve kötüye kullanım koruması v2 tasarımında ele alınacak.

**Veri toplama etkisi:** Her ders için program sayfasına ek olarak detay sayfası da bookmarklet ile alınır (aynı insan tetiklemeli yöntem).

## 8. Builder'a bırakılanlar

- Arayüzün görsel tasarımı (SIS çizelgesine benzeyen haftalık tablo şartıyla).
- Puanlama ağırlıklarının varsayılan değerleri.
- Dosya/klasör düzeni, bileşen yapısı.
- Paylaşım linkinin kodlama biçimi.
- Proje sahibine her adımda anlatılacak "bu ne işe yarıyor" notlarının biçimi (commit mesajları, `docs/` altında kısa notlar vb.).
