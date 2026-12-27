# Clashless görev listesi

Bu liste ajanlara (ChatGPT/Codex) ve katkıcılara verilen işlerdir. Her görev **bir PR**'dır; PR başlığı görev
numarasıyla başlar (`G-014: …`). Kurallar: [katki-kurallari.md](katki-kurallari.md). Önce "İlk sıra" bölümündekiler.

Biçim: **Numara** (öncelik · boy) Başlık — ne. **Kabul:** neler doğru olmalı. **Test:** hangi test eklenmeli.
Öncelik: P1 önce, P3 sonra. Boy: S (yarım gün), M (1–2 gün), L (daha fazla; parçalara böl).

Genel kabul (her görevde geçerli, ayrıca yazılmaz): katki-kurallari.md'ye uyar; `lint/test/build/e2e` sıfırla biter; telefonda
(320 px) çalışır; metin doğru Türkçe; README ve ilgili belge güncellenir; eski testler değiştirilmeden geçer (değişmesi
gerekiyorsa PR'da nedeni yazılır).

**✅ (#PR)** işaretli görev bitmiştir (birleştirildi): tekrar yapılmaz.

## İlk sıra (önce bunlar, bu sırayla)

İlk sıra bitti; sıradaki: aşağıdaki P1 görevleri.

Bitenler: G-180, G-111, G-001, G-002, G-005, G-014, G-149, G-152, G-168, G-027, G-053, G-083, G-028, K-002,
K-077, K-093, K-094, G-006, G-151, G-150, G-155, G-004, G-062, K-007, G-003, G-116, G-181, G-182, K-041, G-097, G-007, G-154, G-112, G-113, G-114, G-115, G-139, G-163, G-159, G-165, G-068, G-074, G-012, G-065, G-020, G-045, K-053, G-013, G-018, G-019, G-009, G-010, G-023, G-025, G-026, G-031, G-030, G-029.

## İncelemeden dersler (ajanlar için; aynı hatayı tekrarlama)

- Görevin adını verdiği yeri değiştir: "Kayıt listesini kopyala" ana sayfadaki düğmedir, yalnız kayıt modu değil (#21).
- Aynı kuralı iki yerde yazma; tek yardımcıya çıkar ve iki yer de onu kullansın (`registrationGroups`, #21).
- Kullanıcıya iç kimlik gösterme (`AA 101.01` değil, `AA 101 için 01`) (#20).
- README'de ilgisiz bilgiyi silme; yeni bilgiyi özelliğin bulunduğu maddeye yaz (#18, #22).
- Arayüz metni gerçek yeri söylemeli ("Ders durumum bölümündeki Verilerimi sil") (#22).
- `npm run build` tip denetimi yapar, Vitest yapmaz: test yeşil diye build'i atlama.
- PR dalları Vercel'de yayınlanmaz (`vercel.json`); PR'ı GitHub Actions'taki test + e2e sınar.
- Commit'e yalnız amaçlanan dosyalar girsin (`git status` ile bak; `node_modules` bağlantısı vb. girmesin).

---

## A. Kayıt günü

- ✅ (#18) **G-001** (P1·S) Kopyalandı geri bildirimi — kayıt modunda ders kodu düğmesine basınca düğme 2 sn "✓ Kopyalandı"
  göstersin (şimdi yalnız ekran okuyucuya duyuruluyor). **Kabul:** görünür ✓, düğme genişliği zıplamaz, ekran okuyucu
  duyurusu kalır. **Test:** bileşen testi; sahte saatle 2 sn sonra eski haline döner.
- ✅ (#19) **G-002** (P1·S) Section kodunu da kopyala — kayıt modunda section metni ("01 + 01/0101") ayrı bir kopyala düğmesi
  olsun. **Kabul:** erişilebilir ad "CMPE 351 section'larını kopyala", kopyalanan metin "01, 01/0101". **Test:** pano
  çağrısı doğrulanır.
- ✅ (#42) **G-003** (P2·S) Ekran kararmasın — kayıt modu açıkken Screen Wake Lock API (destekleniyorsa) ekranı açık tutsun,
  kapanınca bıraksın; desteklenmiyorsa sessizce geçsin. **Test:** `navigator.wakeLock` sahte nesneyle istek/bırakma.
- ✅ (#38) **G-004** (P2·S) Yazı boyutu — kayıt modunda A−/A+ (3 kademe), cihazda hatırlansın (try/catch). **Test:** kademe
  değişince sınıf değişir, yeniden açınca hatırlanır.
- ✅ (#20) **G-005** (P1·M) "Doldu" düğmesi — kayıt modunda her derste "Section doldu" düğmesi: o section'ı hariç tutar
  (`excludeSection`), program yeniden hesaplanır, kayıt modu yeni programla açık kalır, SIS'te işaretli diğer dersler
  korunur. **Kabul:** geri al mümkün; işaretli derslerin section'ları değişmez (sabitlenir). **Test:** App testi: doldu →
  yeni section, işaretli ders aynı kalır; geri al.
- ✅ (#34) **G-006** (P1·S) Saat bilgisi — kayıt modunda her dersin gün/saati küçük yazıyla görünsün (SIS'te doğru section'ı
  seçtiğini doğrulamak için). **Test:** "Pzt 09:00–11:50" metni.
- ✅ (#57) **G-007** (P2·S) Kayıt listesini yazdır — kayıt modunda "Yazdır" düğmesi; yazdırma CSS'i tek sayfa, büyük yazı, QR
  dahil. **Test:** e2e `page.emulateMedia({ media: 'print' })` ile görünürlük.
- ✅ **G-008** (P3·S) Çıkış özeti — kayıt modu kapanırken işaretli/toplam ders sayısını not olarak göster.
- ✅ (#77) **G-009** (P2·S) Kayıt açılış saati — `term.registration.startTime` (isteğe bağlı, "10:00"); geri sayım saat de söylesin.
  Şema + merge seçeneği (`--kayit-saat`). **Test:** countdownText saatli durumlar.
- ✅ (#78) **G-010** (P2·S) Kayıt hatırlatıcısı — "Kayıt gününü takvimime ekle": tek etkinlik .ics, 30 dk önce alarm (VALARM).
  **Test:** ics içeriği (DTSTART, VALARM).
- ✅ **G-011** (P3·S) Tamamlandı — tüm dersler işaretlenince "Kayıt tamamlandı; danışman onayını unutma" notu.
- ✅ (#69) **G-012** (P1·S) Onay gerektiren program — kayıt modunda çakışmalı programda üstte kırmızı bant ve onay isteyen
  dersler. **Test:** conflictSlots varken bant görünür.
- ✅ (#74) **G-013** (P2·S) Çapraz lab etiketi — kayıt modunda çapraz lab satırında "hoca onayı gerekir".
- ✅ (#21) **G-014** (P1·S) Kayıt listesinde SIS sırası — "Kayıt listesini kopyala" metni 1. Alttan / 2. Paket / 3. Seçmeli
  başlıklarıyla gelsin (veri varsa). **Test:** registrationList grup parametresiyle.
- **G-015** (P3·S) Klavye — kayıt modunda 1–9 o sıradaki dersin kodunu kopyalar; yardımda yazar. **Test:** keyDown.
- ✅ (#113) **G-016** (P2·M) Ekle-bırak haftası — `term.addDrop {start,end}`; geri sayım kayıttan sonra ekle-bırakı söyler.
- ✅ (#114) **G-017** (P2·M) Ekle-bırak modu — kayıt işaretli dersler sabitlenip yalnız yeni eklenen derslere program aranır.
  **Kabul:** "SIS'teki kaydımı koru" seçeneği; işaretler sabit section'a dönüşür. **Test:** solver isteği sabitli.
- ✅ (#75) **G-018** (P2·S) QR yanında "Linki kopyala" — QR okutamayanlar için.
- ✅ (#76) **G-019** (P2·S) Çevrim dışı notu — kayıt modunda `navigator.onLine === false` iken "İnternet yok; liste yine de
  kullanılabilir". **Test:** online/offline olayları.
- ✅ (#71) **G-020** (P1·M) Kayıt modu e2e — telefon: aç, işaretle, "doldu" (G-005 sonrası) ya da yedeğe geç, işaret korunur,
  kapat-aç, işaret kalır.
- **G-021** (P2·S) Ekran okuyucu — kayıt modunda her satırın adı "1. adım, alttan, CMPE 102, section 01" biçiminde.
  **Test:** erişilebilir ad.
- **G-022** (P3·S) Doldu işaretini ayrı göster — dolan section'lar listede üstü çizili, "geri al" ile.

## B. Program arama ve tercihler

- ✅ (#79) **G-023** (P2·S) Öğle boşluğu ceza değil — öğle arası tercihi açıkken 12:00–13:50 boşluğu boşluk cezasına
  sayılmasın. **Test:** score testi.
- **G-024** (P3·S) Daha fazla sonuç — 200 sınırına ulaşınca "Daha fazla göster (1000'e kadar)" düğmesi.
- ✅ (#80) **G-025** (P2·S) Deterministik sıra — eşit puanlı programlar section kimliğine göre sabit sırada. **Test:** iki
  çalıştırmada aynı sıra, girdi sırası karışık.
- ✅ (#81) **G-026** (P2·S) Online section ve kampüs günü — online section kampüs gününe ve boşluğa sayılmasın. **Test:** stats.
- ✅ (#25) **G-027** (P1·S) Cumartesi — dönemde hafta sonu dersi varsa "Boş kalsın"da Cmt görünsün.
- ✅ (#28) **G-028** (P1·S) En geç ders saati — "18:00'den sonra ders olmasın" tercihi (çözücü + özet + paylaşım linki v1 ile
  uyumlu yeni alan). **Test:** solver, urlState geri uyumluluk.
- ✅ (#85) **G-029** (P2·S) Günde en fazla N saat ders — tercih + çözücü budaması. **Test:** solver.
- ✅ (#83) **G-030** (P2·S) Herhangi bir boş gün — "Haftada en az bir boş gün olsun" (hangisi olursa). **Test:** solver.
- ✅ (#82) **G-031** (P2·S) Tercihleri sıfırla — varsayılana dön + geri al.
- **G-032** (P3·M) Tercih önizlemesi — hızlı tercih çiplerinin yanında "→ 12 program" (worker'da sınırlı, 200 ms bütçe).
- ✅ (#110) **G-033** (P2·M) İsteğe bağlı ders önceliği — sepette sırala (yukarı/aşağı); sığmazsa önce en düşük öncelikli
  bırakılır. **Test:** solver drop sırası.
- **G-034** (P3·M) "En az N isteğe bağlı ders" — çözücü bu sayının altına inmesin.
- ✅ (#112) **G-035** (P2·M) Çift değişiklik önerisi — tek değişiklik program çıkarmıyorsa "X'i bırak + öğle arasını kapat" gibi
  ikili öneri (ortak bütçe). **Test:** diagnose.
- ✅ (#103) **G-036** (P2·S) Süre dolunca "Daha uzun ara" — 5 sn bütçeyle tekrar.
- **G-037** (P3·S) Arama ilerlemesi — uzun aramada "1,2 sn · 340 bin deneme" göstergesi (worker mesajı).
- ✅ (#112) **G-038** (P2·M) Benzer programları grupla — yalnız lab/PS section'ı farklı programları tek kartta, açılınca seçenekler. (Program kartında "N lab/PS çeşidi daha var" ve atlama bağlantıları.)
- **G-039** (P3·S) Puan dökümü — "Neden bu sırada?": boşluk 2×3, gün 4×2, çakışma 0.
- **G-040** (P3·S) Boşluk hiç olmasın — sert kısıt seçeneği.
- ✅ (#93) **G-041** (P2·S) Tablodan sabitle — blok ayrıntısında "Bu section'ı sabitle".
- ✅ (#93) **G-042** (P2·S) Tablodan hariç tut — blok ayrıntısında "Bu section'ı hariç tut".
- **G-043** (P3·S) Sabitli section simgesi — tabloda ve listede 🔒 (aria ile).
- **G-044** (P3·S) Çapraz lab bağlantısı — tabloda lab'ın hangi teoriye ait olduğu ayrıntıda.
- ✅ (#72) **G-045** (P1·M) Fuzz testi CI'da — tohumlu 300 rastgele örnekte çözücü = kaba kuvvet (testte), 10 sn altında.
- ✅ (#86) **G-046** (P2·S) Lab+PS gruplama testi — section-kinds ile hem lab hem PS isteyen ders.
- ✅ (#101) **G-047** (P2·S) Meşgul saat adı — "İş", "Kulüp"; tabloda gri blok olarak görünsün.
- **G-048** (P3·L) Meşgul saati tablodan ekle — boş hücreye dokun/sürükle.
- ✅ **G-049** (P3·S) Gün gün başlangıç–bitiş — özette "Pzt 9–12 · Çar 13–17".
- **G-050** (P3·S) Gün başına zorluk dağılımı — aynı güne iki zor ders gelirse not.
- ✅ (#98) **G-051** (P2·S) Sıralamayı hatırla — cihazda.
- ✅ (#103) **G-052** (P2·S) Favoriyi plana kaydet — favori yıldızı yanında "Plan olarak kaydet".

## C. Ders seçimi, öneriler, müfredat

- ✅ (#26) **G-053** (P1·S) Aramada saat özeti — sonuçlarda "Pzt 9–11, Per 13" kısa özeti.
- **G-054** (P2·M) Ders dili — yer imi ECTS "Dil" alanını okusun, şema `language`, aramada etiket.
- **G-055** (P2·S) Dil süzgeci — İngilizce/Türkçe (G-054 sonrası).
- **G-056** (P3·S) Online section süzgeci.
- ✅ (#103) **G-057** (P2·S) "Boşluğuma uyan seçmeliler" süzgeci — ders durumu yüklüyken.
- **G-058** (P3·S) İngilizce ad araması — veri varsa.
- **G-059** (P3·M) Yazım toleransı — tek harf hatasında "Bunu mu demek istedin: CMPE 351".
- ✅ (#110) **G-060** (P2·M) Arama sonuçlarında ok tuşları — listbox deseni, Enter ekler. **Test:** klavye.
- **G-061** (P3·S) Son eklenen dersler — cihazda 5 ders, tek dokunuşla tekrar ekle.
- ✅ (#40) **G-062** (P1·M) Ders durumu tablosu — yıl/dönem, ders, not, durum (geçti/tekrar alınabilir/alttan/sürüyor); yalnız
  tarayıcıda. **Test:** fixture ile satırlar.
- **G-063** (P2·M) GANO tahmini — kredi ağırlıklı ortalama; harf→puan ölçeği bir sabitte, **proje sahibi doğrulamadan
  yayınlanmaz** (özellik bayrağı kapalı gelir). **Test:** hesap.
- **G-064** (P3·M) Not yükseltme simülasyonu — G-063 sonrası.
- ✅ (#70) **G-065** (P1·S) Alttan ders önceliği — alttan dersin tüm section'ları diğer derslerle çakışıyorsa "kayıtta önce bunu al"
  uyarısı. **Test:** diagnose/öneri.
- ✅ (#89) **G-066** (P2·S) IP ile sağlanan ön koşul — "sürüyor (IP) ile sağlanıyor; dersten kalırsan geçersiz" notu.
- ✅ (#88) **G-067** (P2·S) Açılmayan zorunlular — "bu dönem açılmayan zorunlu dersler" listesi.
- ✅ (#67) **G-068** (P1·S) Seçmeli önerilerinde ders adı — çipte kod, altında kısa ad (telefonda kırpılmış).
- **G-069** (P2·S) Seçmeli etiketleri — "devam zorunlu", "online", "İngilizce".
- ✅ (#91) **G-070** (P2·S) Kredi uyuşmazlığı — boşluk 5 kr, ders 3 kr ise uyarı.
- ✅ (#92) **G-071** (P2·S) Bölüm arama kutusu — bölüm seçiminde yazarak süzme.
- ✅ (#103) **G-072** (P2·S) Fakülteye göre grupla — optgroup.
- ✅ (#94) **G-073** (P2·S) Önerilen toplam AKTS — "Ders durumum" özetinde.
- ✅ (#68) **G-074** (P1·S) "Önerilenlerle program kur" — ekle ve Program bölümüne git.
- **G-075** (P3·S) Kalınan seçmeli karşılaştırması — yeniden açılan boşlukta "aynı dersi tekrar al" ile listedeki
  diğer dersler zorluk ve sığma yönünden yan yana.
- **G-076** (P3·S) İngilizce SIS metni — başlık/not çeşitlemeleri (örnek gelince).
- ✅ (#110) **G-077** (P2·M) Konu araması — haftalık konularda ara ("SQL" → CMPE 351).
- **G-078** (P3·S) Zorluk bileşen çubukları — ara/final/proje.
- ✅ (#102) **G-079** (P2·S) Zorluk süzgeci — "zorluk ≤ 5".
- ✅ (#103) **G-080** (P2·S) İlk 3 — "Programına sığan en kolay 3 seçmeli" kısa satırı.
- ✅ (#97) **G-081** (P2·S) Ders hangi listelerde — ayrıntıda seçmeli listeleri.
- **G-082** (P3·S) Diğer dönemde açılıyor mu — birden çok dönem verisi varsa.

## D. Telefon ve arayüz

- ✅ (#27) **G-083** (P1·S) Alt çubukta etkin bölüm — görünen bölüm vurgulu (IntersectionObserver), `aria-current`.
- ✅ (#96) **G-084** (P2·S) Program sekmesi boşken neden — "Ders ekle" kısa yönlendirmesi.
- **G-085** (P3·S) Bugün vurgusu — gün gün listede bugün (dönem içindeyse).
- ✅ (#95) **G-086** (P2·S) Boşluk satırı — gün gün listede "2 saat boşluk".
- ✅ (#100) **G-087** (P2·S) Çakışma birleşik — gün gün listede çakışan dersler tek uyarı kartında.
- **G-088** (P3·M) Gün seçici — telefonda tablo yerine Pzt|Sal… sekmeli gün görünümü.
- ✅ (#103) **G-089** (P2·S) Tema seçimi — sistem/açık/koyu, cihazda hatırla, `data-theme`.
- **G-090** (P3·S) Tam ekran kayıt modu — Fullscreen API isteğe bağlı.
- **G-091** (P3·S) Titreşim — kopyalama/işaretlemede kısa `navigator.vibrate` (destek varsa, tercih kapatılabilir).
- ✅ (#103) **G-092** (P2·S) Yapışkan arama — telefonda arama yazarken kutu üstte sabit.
- **G-093** (P3·M) Kaydırarak sil — sepette sola kaydır = çıkar (geri al ile).
- **G-094** (P3·S) Yatay ekran — tablo tam genişlik.
- ✅ (#104) **G-095** (P2·S) Veriyi yenile — önbellek yerine ağdan çek düğmesi (footer).
- **G-096** (P3·S) Kompakt boş durum — telefonda 3 adım kartları.
- ✅ (#56) **G-097** (P1·M) Tek bildirim bileşeni (toast) — kopyalandı/geri al/hata tek yerden, aria-live tek kaynak.
- ✅ (#90) **G-098** (P2·S) İskelet yükleme — veri gelirken.
- **G-099** (P3·S) Geçiş animasyonu — reduced-motion'a uygun.
- ✅ (#87) **G-100** (P2·S) Uzun ad taşması — 320 px'te ellipsis + title.
- ✅ (#104) **G-101** (P2·S) Tercih rozeti — varsayılandan farklı tercih sayısı.
- **G-102** (P3·S) Otomatik odak — masaüstünde sepet boşken arama kutusu.
- ✅ (#104) **G-103** (P2·S) Sürüm bilgisi — footer'da kısa commit ve tarih (build zamanı).
- **G-104** (P3·S) "Ne yeni?" — güncelleme bildiriminde kısa notlar.
- **G-105** (P3·S) Kısayol yardımı — "?" penceresi.
- ✅ (#104) **G-106** (P2·S) Yazdırma başlığı — dönem, tarih, özet satırı.
- **G-107** (P3·S) PNG koyu tema.
- ✅ (#105) **G-108** (P2·S) PNG lejantı — kod → ad.
- ✅ (#105) **G-109** (P2·S) Dikey resimde özet satırı.
- **G-110** (P3·S) Şu an çizgisi — tabloda bugünkü saat (dönem içindeyse).

## E. Erişilebilirlik

- ✅ (#17) **G-111** (P1·S) axe kapsamı — kayıt modu, karşılaştırma, ders ayrıntısı, tercihler açıkken tarama.
- ✅ (#59) **G-112** (P2·S) Tablo başlık ilişkisi — caption ve scope doğrulaması.
- ✅ (#60) **G-113** (P2·M) Tab sırası e2e — klavyeyle baştan sona akış.
- ✅ (#61) **G-114** (P2·S) Tek canlı bölge — sonuç değişince tek duyuru.
- ✅ (#62) **G-115** (P2·S) Form hataları — aria-describedby (AKTS sınırı, plan adı).
- ✅ (#45) **G-116** (P1·S) Koyu tema kontrastı — axe koyu modda.
- **G-117** (P3·S) Başlık düzeyleri — h2/h3 tutarlılığı.
- **G-118** (P3·S) Zorluk rozeti — aria-controls.
- ✅ (#109) **G-119** (P2·S) Kaydırmanın düğme karşılığı — parmakla yapılan her işlemin (program değiştirme, sepetten silme) (Doğrulandı: tek hareket program kaydırma; "Önceki/Sonraki program" düğmeleri ve ←/→ tuşları var, Results.test kapsıyor; sepetten silme zaten düğme.)
  düğmeyle yapılabildiğini doğrulayan test.
- ✅ (#104) **G-120** (P2·S) %200 yazı — taşma testi.
- ✅ (#104) **G-121** (P2·S) Yumuşak kaydırma — reduced-motion'da kapalı.
- **G-122** (P3·S) lang="en" — İngilizce ders adları.
- **G-123** (P3·S) Simge düğmelerinde görünür odak ve ipucu.
- ✅ (#104) **G-124** (P2·S) Odak döngüsü — kayıt modunda Tab sonda başa döner.

## F. Veri hattı

- **G-125** (P1·M · engelli: gerçek sayfa örneği) Bölüm müfredatı ayrıştırıcısı — ECTS program sayfası → programs.json.
- **G-126** (P2·S) Yer imi: dil ve verildiği dönem alanları.
- ✅ (#105) **G-127** (P2·S) Dışa aktarma şema sürümü — merge eski sürümü uyarır.
- **G-128** (P3·S) Dosya adı çakışması — aynı ders iki kez kaydedilirse.
- ✅ (#105) **G-129** (P2·S) Yer imi rehberi — yer-imi.html adım adım ve sık hatalar.
- ✅ (#105) **G-130** (P2·S) Lab+PS aday raporu — section-kinds.json doldurmak için liste.
- ✅ (#105) **G-131** (P2·S) Merge özet raporu — Markdown (ders, section, uyarı).
- ✅ (#105) **G-132** (P2·S) Tanınmayan ön koşul raporu.
- **G-133** (P3·S) Aynı kod iki ad — uyarı.
- **G-134** (P3·S) Saat aralığı dışı oturum — uyarı.
- **G-135** (P3·S) Oturumsuz ama online değil section — uyarı.
- **G-136** (P2·M) Ayrıntıyı ayır — haftalık konular ayrı dosya, ihtiyaçta yükle.
- **G-137** (P3·S) Dönem durumu — terms.json'da taslak/yayında/arşiv alanı; taslak dönem listede görünmez.
- **G-138** (P3·S) Kapsanan bölümler — terms.json'da liste, sitede gösterim.
- ✅ (#63) **G-139** (P1·S) Veri şeması testi — public/data/*.json her PR'da parseTerm'den geçer.
- **G-140** (P3·S) Büyük örnek dönem üreticisi — perf testleri için araç.
- ✅ (#105) **G-141** (P2·S) difficulty.json şablonu — puanı olmayan derslerin listesi.
- **G-142** (P3·S) Zorluk tutarlılığı — benzer dağılımda aşırı farklı puan uyarısı.
- ✅ (#105) **G-143** (P2·S) Merge `--dry-run`.
- ✅ (#104) **G-144** (P2·S) "Veri x gün önce güncellendi" biçimi.
- ✅ (#105) **G-145** (P2·S) Dönem kimliği yardımcısı — "2026-2" → "2026-2027 Bahar" tek yerde.
- **G-146** (P3·M) Çapraz listelenen dersler — `crossListed` ve birlikte gösterim.
- **G-147** (P3·S) Hoca adı normalizasyonu.
- **G-148** (P3·S) Derslik normalizasyonu.

## G. Gizlilik, güvenlik, dayanıklılık

- ✅ (#22) **G-149** (P1·S) Gizlilik sayfası — gizlilik.html: ne nerede işlenir, analitik ne toplar, nasıl silinir; footer bağlantısı.
- ✅ (#36) **G-150** (P2·S) Uzun link uyarısı — 1000+ karakterde QR okunabilirliği notu.
- ✅ (#35) **G-151** (P1·S) Link sürüm uyumu — v1 linkleri her yeni alanla açılmaya devam eder (test).
- ✅ (#23) **G-152** (P1·M) Bozuk kayıt onarımı — store alanları zod ile doğrulanır; bozuk alan varsayılana döner, diğerleri kalır.
- **G-153** (P3·S) Önbellek sınırı — service worker en fazla 3 dönem verisi.
- ✅ (#58) **G-154** (P2·S) Güncellemeyi ertele — kayıt modu açıkken "yenile" önerisi bekler.
- ✅ (#37) **G-155** (P2·S) Hata ayrıntısını kopyala — yalnız teknik mesaj ve sürüm.
- ✅ (#104) **G-156** (P2·S) Genel hata yakalayıcı — unhandledrejection için nazik not.
- **G-157** (P3·S) Lisans denetimi CI'da.
- **G-158** (P2·S) npm audit CI'da (high). (Engelli: üretimdeki tek yüksek açık zod 3'te; zod 4 testleri geçiyor ama ana paketi 107 → 120 KB yapıp G-174 bütçesini aşıyor. Önce zod/mini'ye geçiş gerekir. Geliştirme bağımlılıklarındaki açıklar vitest zincirinde.)
- ✅ (#65) **G-159** (P1·S) CSP testi — e2e'de konsolda CSP ihlali yok (vercel.json başlığını preview sunucusuna da uygula).
- ✅ (#109) **G-160** (P2·S) Yayın sonrası duman testi — main'e gönderimden sonra canlı sitede güvenlik başlıkları ve
  /data/terms.json 200 (GitHub Action, curl; otomatik istek yalnız kendi sitemize).
- ✅ (#106) **G-161** (P2·S) Plan adı sınırları — uzunluk ve karakter testi.
- ✅ (#106) **G-162** (P2·S) Yapıştırma boyut sınırı — 200 KB üstü reddedilir, açıklamalı.
- ✅ (#64) **G-163** (P1·S) Analitik gizlilik testi — track parametrelerinde ders kodu/not yok.
- **G-164** (P3·S) Ölçümü kapat — ayarlardan analitik/hız ölçümünü kapatma.
- ✅ (#66) **G-165** (P1·S) Link onayı — paylaşım linki mevcut sepeti ezmeden önce "Bu link şu dersleri içeriyor; yükleyeyim mi?"
  (mevcut sepet boşsa sormaz).
- ✅ (#108) **G-166** (P2·S) Çoklu sekme — storage olayıyla senkron ya da uyarı.

## H. Performans

- ✅ (#114) **G-167** (P2·M) Lighthouse CI — mobil: performans ≥ 90, erişilebilirlik 100 (preview korumasını aşmadan yerel build). (Erişilebilirlik 100 CI'da zorunlu. Performans yerelde 92, CI makinesinde ~70: uyarı olarak raporlanıyor; açılışta ara sıra kalan kayma ve bloke süresi ayrı iş.)
- ✅ (#24) **G-168** (P1·S) Dışa aktarmaları tembel yükle — png/ics/advisor dinamik import; ana paket küçülür (ölç).
- ✅ (#106) **G-169** (P2·S) Pencereleri tembel yükle — kayıt modu, karşılaştırma.
- ✅ (#109) **G-170** (P2·S) Font alt kümeleri — latin + latin-ext, kullanılan ağırlıklar. (Zaten sağlanıyordu: @fontsource ağırlık dosyaları yalnız latin + latin-ext; 400/500/600/800; .woff yedekleri ön belleğe alınmıyor.)
- ✅ (#107) **G-171** (P2·S) Arama gecikmesi — büyük veride 100 ms debounce (küçük veride anında).
- ✅ (#108) **G-172** (P2·S) Çözücü kıyas betiği — `npm run bench`; sabit örneklerde süre ve düğüm sayısı, sonuç dosyası.
- **G-173** (P3·M) Gereksiz render ölçümü ve memo.
- ✅ (#106) **G-174** (P2·S) Paket boyutu bütçesi — CI'da ana paket gzip 110 KB'ı aşarsa başarısız.
- **G-175** (P3·S) Seçenek önbelleği — çözücüde ders+tercih değişmedikçe.
- **G-176** (P3·S) Veri ön yükleme — preload.

## I. Test ve kalite

- ✅ (#108) **G-177** (P2·S) Kapsam raporu — CI'da, eşik %85 satır.
- **G-178** (P3·M) Mutasyon testi — solver ve student için ayda bir.
- **G-179** (P2·M) Görsel regresyon — ana ekran, telefon, koyu tema ekran görüntüsü testleri.
- ✅ (#16) **G-180** (P1·M) Örnek öğrenci e2e — yapıştır → hepsini ekle → program → kayıt modu → işaretle (telefon + masaüstü).
- ✅ (#46) **G-181** (P1·S) Bölümünü seç e2e.
- ✅ (#47) **G-182** (P1·S) QR/paylaşım linki e2e — açılınca aynı (sabitli) program.
- ✅ (#107) **G-183** (P2·S) ICS indirme e2e — tatil EXDATE içerikte.
- ✅ (#106) **G-184** (P2·S) Link çözücü fuzz — bozuk girdilerde çökme yok.
- ✅ (#106) **G-185** (P2·S) Müfredat ayrıştırıcı varyasyonları — CRLF, boş satır, fazla sekme.
- ✅ **G-186** (P2·S) Test yardımcılarını birleştir — tekrar eden `mk`/`course` yardımcıları tek dosyada.
- **G-187** (P3·S) Test adları Türkçe — kalan İngilizce adlar.
- ✅ (#106) **G-188** (P2·S) Playwright raporu CI artefaktı — başarısızlıkta.
- **G-189** (P3·S) Ön-commit kancası — lint-staged + prettier.
- **G-190** (P3·S) TypeScript sıkılığı — `exactOptionalPropertyTypes` değerlendirmesi (rapor + uygulanabilirse PR).

## J. Paylaşım ve birlikte planlama

- ✅ **G-191** (P2·S) Paylaşılan plan bandı — "Bu bir arkadaşının planı; kendi sepetine kopyala".
- **G-192** (P3·M) Arkadaşla aynı section — iki paylaşım linkini karşılaştır, ortak derslerde aynı section'ı öner.
- ✅ (#106) **G-193** (P2·S) Danışman metninde AKTS ve ön koşul uyarıları.
- ✅ **G-194** (P3·S) Danışmana e-posta — `mailto:` konu ve gövdeyle (alıcı boş).

## K. Belgeler ve görünürlük

- ✅ (#107) **G-195** (P2·S) README İngilizce özet — CV için kısa bölüm.
- ✅ (#109) **G-196** (P2·S) Çözücü diyagramı — mimari belgede SVG.
- ✅ **G-197** (P3·S) İnsanlar için kısa CONTRIBUTING.md — katki-kurallari.md'ye bağlantı, yerelde çalıştırma.
- **G-198** (P2·S) Demo videosu — Playwright videosu ile 30 sn akış, README'de GIF.
- ✅ **G-199** (P3·S) Karar kayıtları (ADR) — sunucusuz mimari, yer imi, zorluk puanı.
- ✅ **G-200** (P3·S) CHANGELOG.md.
- **G-201** (P3·S) Üçüncü taraf lisans listesi.
- ✅ (#107) **G-202** (P2·S) SSS sayfası — SIS akışı, paket, section, ön koşul, seçmeli kuralları.

---

## ChatGPT'nin 110 fikrinden seçilenler (K-numara = orijinal numara)

Değerlendirme: 110 fikirden 63'ü alındı. Alınmayanlar ya zaten var (ör. 010 "dolarsa" alternatifleri, 059 kaynak
bağlantısı, 088 hareketi azalt, 096 çevrim dışı veri yaşı), ya başka maddenin tekrarı (038, 039, 045, 047, 049, 067, 075,
092), ya ilke cümlesi (040, 060, 064, 069), ya da sunucu/dış servis gerektiriyor (062, 076, 099) ya da süreç işi (056, 070,
107). Alınanlar kabul ölçütüyle yeniden yazıldı.

- ✅ (#29) **K-002** (P1·S) Sıradaki ders kartı — kayıt modunda işaretlenmemiş ilk ders büyük kartta, kopyala düğmeleriyle.
- ✅ (#109) **K-003** (P2·S) SIS hata türüne göre yol — "Section dolu / kota / ön koşul / zaman çakışması" seçilince ne yapılacağı
  kısa yönerge (alternatif, danışman, başka section).
- ✅ (#110) **K-004** (P2·M) Yedek zinciri — her ders için 1., 2., 3. yedek, programın geri kalanını en az bozana göre sıralı.
- **K-005** (P2·M · engelli: paket verisi) Paket bütünlüğü — dönem paketindeki derslerin hepsi listede mi.
- ✅ (#41) **K-007** (P1·S) Kayıt öncesi son kontrol — zorunlu, seçmeli boşluk, AKTS sınırı, ön koşul ve onay gereken çakışma tek
  listede (✓/⚠).
- ✅ (#111) **K-011** (P2·M) Kişisel ağırlıklar — boş gün, erken saat, boşluk, zorluk önemi (3 kademe); puanda kullanılır. (Boşluk, kampüs günü, sabah 9; zorluk önemi ayrı iş: puan çözücüde değil.)
- **K-012** (P3·M) İyi programlar haritası — en az gün/boşluk/zorluk eksenlerinde Pareto programlar.
- **K-013** (P3·S) Günlük yük dengesi — bir güne yığılmayı azaltan tercih.
- ✅ (#109) **K-014** (P2·S) Arka arkaya en fazla N saat — tercih.
- **K-015** (P3·S) Kampüste kalma süresi sınırı — ilk dersten son derse en fazla N saat.
- ✅ (#109) **K-016** (P2·S) Kampüs geçiş tamponu — molasız kampüs değişimini sert kısıt yapma seçeneği.
- ✅ (#111) **K-018** (P2·M) Gün bazında saat aralığı — her gün için ayrı en erken/en geç saat.
- ✅ (#110) **K-019** (P2·M) Program dayanıklılığı — her dersin kaç yedeği var; az yedekli programı işaretle.
- ✅ (#112) **K-020** (P2·S) En küçük değişiklik — program yoksa tek ya da iki değişiklikle çözüm (G-035 ile birlikte).
- **K-021** (P3·L) Çok dönemli taslak — ön koşul zinciriyle gelecek dönemler (yalnız tahmin, uyarılı).
- **K-022** (P2·M · engelli: örnek) Çift anadal/yandal senaryosu.
- ✅ (#110) **K-023** (P2·M) Ön koşul haritası — dersin açtığı dersler zinciri görsel (SVG).
- **K-024** (P3·S) Kritik yol uyarısı — en çok dersi kilitleyen eksik ön koşul.
- ✅ (#108) **K-025** (P2·S) Kalan kredi — müfredata göre tamamlanan/kalan (mevcut ilerlemeyi genişletir).
- **K-028** (P3·S) Alttan dersin etkisi — sonraki dönemlerde kilitlediği dersler.
- ✅ (#109) **K-029** (P2·S) Seçmeli hakları haritası — hangi dersin hangi boşluğu doldurduğu.
- **K-030** (P3·S) Mezuniyet riski notu — eksik şartlar, kesin vaat yok.
- **K-031** (P3·S) Çalışma saati aralığı — ECTS iş yükünden haftalık tahmini aralık olarak.
- ✅ (#108) **K-032** (P2·S) Değerlendirme karşılaştırması — sepetteki derslerin sınav/proje oranları yan yana.
- **K-033** (P3·S) Dönem zorluk tavanı — tercih; aşınca uyarı.
- ✅ (#107) **K-035** (P2·S) Zorluk güven düzeyi — veri tarihi ve "tahmin" etiketi.
- **K-037** (P3·M) Konu etiketi süzgeci — haftalık konulardan etiket.
- ✅ (#54) **K-041** (P1·M) Takvimden meşgul saat — .ics dosyasını yerelde okuyup meşgul saatlere çevir (dosya cihazdan çıkmaz).
- ✅ (#107) **K-042** (P2·S) Meşgul saat şablonu — kaydet, sonraki dönemde kullan.
- **K-043** (P3·S) Yol süresi — ilk dersten önce/son dersten sonra tampon (cihazda).
- **K-044** (P3·S) Haftalık iş yükü bütçesi — iş saatleri + tahmini çalışma.
- ✅ (#112) **K-046** (P2·M) Sert/esnek tercih — her tercih "kesin" ya da "mümkünse".
- **K-050** (P3·S) Tercih profilleri — "İş haftası", "Normal" profilleri.
- **K-051** (P2·S) Ders başına veri tarihi — yer imi kayıt zamanı ders düzeyinde.
- ✅ (#73) **K-053** (P1·M) Dönem farkı — yeni veri gelince eski dosyaya göre eklenen/silinen/saat değişen section raporu; sitede
  "Saati değişen dersler" notu (kayıtlı planı etkiliyorsa).
- ✅ (#109) **K-054** (P2·S) Kapsam göstergesi — hangi bölümlerin verisi var/eksik.
- ✅ **K-057** (P3·S) Düzeltme geçmişi — veri düzeltmeleri CHANGELOG'da.
- ✅ (#106) **K-058** (P2·S) Arşiv dönemi etiketi — eski dönem seçilince "arşiv" bandı.
- **K-061** (P2·M · engelli: iletişim kanalı kararı) Bağlamlı hata bildirimi — ders/section bilgisi kullanıcı onayıyla.
- **K-065** (P3·S) Kişisel zorluk notu — cihazda, genel puandan ayrı.
- ✅ **K-071** (P2·S) Salt okunur paylaşım — alıcı önce görür, "Kendi sepetime kopyala" ile alır (G-165 ile).
- ✅ (#107) **K-072** (P2·S) Paylaşım önizlemesi — linkte ne var, oluşturmadan önce.
- **K-074** (P3·L) Ortak boş saat bulucu — birden çok paylaşım linkinden kesişen boş saatler (dersler gösterilmez).
- ✅ (#30) **K-077** (P1·S) Plan dosyası — planları JSON olarak dışa/içe aktar (öğrenci notu girmez).
- ✅ (#107) **K-079** (P2·S) QR içerik özeti — QR'ın yanında linkte ne olduğu.
- ✅ (#106) **K-080** (P2·S) Planı kopyala — "A planı (kopya)".
- ✅ (#112) **K-081** (P2·M) İlk kullanım sihirbazı — yapıştır / bölüm seç / sadece ara yolları.
- **K-082** (P3·S) Örnek senaryolar — örnek dönemde 3 farklı örnek öğrenci (alttanlı, yeni başlayan, son sınıf).
- ✅ (#107) **K-083** (P2·S) Takılma yardımı — "program çıkmıyor" durumuna kısa SSS bağlantısı.
- ✅ (#108) **K-084** (P2·S) Section/paket sözlüğü — kısa açıklama ipuçları.
- **K-085** (P3·S) Tam klavye — kısayollar (G-105 ile).
- ✅ (#106) **K-086** (P2·S) Metin program özeti — ekran okuyucu için gün gün düz metin.
- ✅ (#106) **K-087** (P2·S) Renksiz çakışma — çakışmada desen ve ikon.
- ✅ (#106) **K-089** (P2·S) Yakınlaştırma — G-120 ile birlikte.
- ✅ (#107) **K-091** (P2·S) Paylaşım alanları — linke tercihleri ekle/ekleme seçimi.
- ✅ (#31) **K-093** (P1·S) Cihazdaki verilerim — plan, favori, kayıt işareti, ders durumu: liste ve tek tek silme.
- ✅ (#33) **K-094** (P1·S) Tümünü temizle — tek düğme, onaylı (paylaşılan cihaz için).
- ✅ (#108) **K-095** (P2·S) Yapıştırma önizlemesi — tanınan satır sayısı, tanınmayanlar (yerelde).
- ✅ (#106) **K-098** (P2·S) SIS sınırı notu — "Clashless parola istemez, kayıt yapmaz" kısa metin.
- **K-100** (P3·S) Veri akışı diyagramı — gizlilik sayfasında.
- **K-102** (P2·M) Resmi dosya şeması — üniversite CSV/JSON verirse içe aktarma ve doğrulama.
- **K-104** (P3·S) Danışman görünümü — yazdırılabilir özet (ön koşul, AKTS, onaylar).
- ✅ (#108) **K-106** (P2·S) Veri etiği sayfası — erişim yöntemi, izin, düzeltme yolu.

## Proje sahibine bağlı (ajan yapmaz, karar ya da veri bekler)

- SIS paket ekranı örneği → paket modeli (K-005 ve çözücüde paket seçimi).
- Çift anadal/yandal müfredat sayfası örneği → K-022.
- ECTS bölüm müfredatı sayfası örneği → G-125.
- Hata bildirimi/geri bildirim kanalı (e-posta mı, form mu) → K-061.
- GANO harf→puan ölçeğinin Bilgi'ye göre doğrulanması → G-063 yayını.
- Kayıt ve ekle-bırak tarihleri (akademik takvim) → G-009, G-016.
- Kendi alan adı, İngilizce arayüz kararı, öğrenci puanlaması (bölüm onayı).
