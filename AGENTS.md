# Clashless — katkı kuralları (yapay zekâ ajanları ve insanlar için)

Bu dosya, repoda çalışan her ajanın (ChatGPT/Codex, Claude) ve insanın uyacağı kurallardır. Her PR bu kurallara göre
incelenir; uymayan PR düzeltilir ya da kapatılır. Görev listesi: [docs/gorevler.md](docs/gorevler.md).

## 1. Ürün

- Amaç: Bilgi öğrencisinin **en iyi programı kayıttan önce, en kolay ve en hızlı** kurması; kayıt günü SIS'te hazır
  listeyi sırayla seçip hızlıca çıkması (önce alttan, sonra dönem paketi, en son seçmeli). Çakışma kontrolü bunun bir
  parçasıdır, tamamı değil.
- Önce [README.md](README.md), [docs/mimari.md](docs/mimari.md) ve tasarım belgesi
  ([docs/superpowers/specs/2026-12-04-cakismasin-design.md](docs/superpowers/specs/2026-12-04-cakismasin-design.md))
  okunur. Var olan bir özelliği yeniden yazma; genişlet.

## 2. Kesin yasaklar

- `ects.bilgi.edu.tr` ya da SIS'e **otomatik istek yok** (robots.txt `/Course/` kapalı). Kod, test ya da betik bu
  sitelere bağlanmaz. Veri yalnızca kullanıcının tıkladığı yer imiyle ya da üniversitenin verdiği dosyayla gelir.
- Öğrencinin ders durumu (SIS'ten yapıştırılan metin, notlar) **yalnızca tarayıcıda** işlenir: sunucuya, paylaşım
  linkine, QR'a, analitiğe, kayıtlı planlara, hata kayıtlarına girmez. "Bu cihazda hatırla" seçilmedikçe diske yazılmaz.
- Repoya gerçek öğrenci verisi, gerçek kişi adı/numarası, sır, anahtar konmaz. Test verisi uydurmadır.
- Hoca ya da section **değerlendirmesi/sıralaması yok**. Zorluk puanı dersin müfredatından tahmindir ve öyle yazar.
- `main`'e doğrudan push yok. Her iş ayrı dalda, PR olarak. PR'ı ajan birleştirmez; inceleyen birleştirir.
- Yeni bağımlılık eklemeden önce PR açıklamasında gerekçe yaz (boyut, lisans, alternatifi neden yok). Büyük sürüm
  yükseltmesi (React 19, zod 4 vb.) ayrı PR.
- Dış servis (form, hata izleme, veritabanı) eklemek proje sahibinin kararıdır; görev açıkça söylemedikçe ekleme.

## 3. Dil ve metin

- Arayüz **Türkçe**. Terim: **section** ("şube" değil), "alttan", "seçmeli", "paket", "AKTS", "kredi".
- Ekler sayının ve kelimenin okunuşuna göre: sayılar için `withDative` (`src/ui/format.ts`: 2'ye, 6'ya, 9'a, 10'a),
  saatler için `hourWithSuffix` ("13:00'te"), ay adları için `registration.ts`'teki tablo (Eylül'e, Ocak'a).
  Elle `'e`/`'a` yazma.
- Kod yorumları ve test adları Türkçe; değişken ve fonksiyon adları İngilizce (mevcut düzen).
- Arayüz metni dürüst olmalı: davranışın yapmadığı bir şeyi söyleme ("aynı program açılır" gibi). Belirsizse "olabilir".

## 4. Kod

- TypeScript strict, `any` yok. Mevcut desenleri kullan: zustand store (`src/state/store.ts`, kalıcı alanlar
  `partialize` + `merge` ile), saf mantık `src/solver`, `src/student`; bileşenler `src/ui`.
- Bileşen dosyası yalnız bileşen dışa aktarır (react-refresh kuralı); yardımcılar ayrı `.ts` dosyasına.
- Şablon dizeler (`${a} b`) kullan, `+` ile birleştirme yapma.
- Tarih/saat: İstanbul UTC+3; yerel gün için `new Date(y, m-1, d)`. Gün indeksi 0 = Pazartesi.
- Tarayıcı depolaması her zaman `try/catch` içinde; kapalıysa uygulama çalışmaya devam eder.
- Telefonda kullanılabilir: dokunma alanı en az 44 px (`@media (pointer: coarse)`), 320 px genişlikte yatay taşma yok,
  alt çubuk (`.mobile-nav`) içeriği örtmez.
- Erişilebilirlik: her düğmenin görünen yazısı erişilebilir adın içinde geçer (WCAG 2.5.3); renk tek başına bilgi
  taşımaz; açılan pencere `role="dialog" aria-modal`, Esc kapatır, odak geri döner.
- Performans: ana paket şu an ~97 KB (gzip). Büyük kod (dışa aktarma, nadir pencereler) gerekirse dinamik `import()`.

## 5. Test (her PR'da zorunlu)

- Her davranış değişikliği **önce kırmızı, sonra yeşil** testle gelir. Hata düzeltmesinde: hatayı gösteren test önce.
- Birim/bileşen: Vitest + Testing Library (`src/**/*.test.ts(x)`). Uçtan uca: Playwright (`e2e/`), masaüstü + telefon
  (Pixel 7) + 320 px; arayüz değişikliğinde ilgili e2e testi ve axe taraması (`e2e/a11y.spec.ts`) geçmeli.
- Test, yanlış davranışta gerçekten kalmalı: yalnız "render edildi" diyen test yetmez; sonucu doğrula.
- Test verisinde ders kodu en az 2 harf (`AA 101`), çünkü kod deseni 2–5 harf.
- Zamana bağlı test yok (yarış durumları): `findBy`/`waitFor`, sabit tarih için `new Date(...)` parametresi.

PR açmadan önce yerelde **hepsi** çıkış kodu 0 ile bitmeli:

```bash
npm run lint && npm test && npm run build && npx playwright test
```

## 6. PR

- Bir PR = bir görev (gorevler.md'deki numarasıyla: "G-042: …"). Küçük tut; ilgisiz değişiklik ekleme.
- Taslak (draft) olarak değil, **hazır** aç.
- Açıklama şablonu:
  - **Ne:** 2–4 madde.
  - **Neden:** hangi öğrenci sorununu çözüyor.
  - **Nasıl doğrulandı:** eklenen testlerin adları; yerel komutların sonucu (`lint=0 test=0 build=0 e2e=0`).
  - **Ekran görüntüsü:** arayüz değiştiyse masaüstü ve telefon (320 px) görüntüsü.
  - **Bilinen sınırlar:** yapılmayanlar, varsayımlar.
- Belgeleri güncelle: README özellik listesi, gerekiyorsa `docs/mimari.md`, veri biçimi değiştiyse
  `docs/veri-guncelleme.md`, tasarım kararıysa tasarım belgesine kısa bir bölüm.
- Commit mesajları Türkçe ve kısa: `feat: …`, `fix: …`, `test: …`, `docs: …`.

## 7. İnceleme ölçütü (PR böyle değerlendirilir)

Birleştirilir: kurallara uyuyor, testler doğru şeyi sınıyor, metin doğru Türkçe, telefonda çalışıyor, eski özellik
bozulmuyor. Düzeltilir: küçük eksik. Kısmen alınır: PR'ın bir kısmı iyi. Kapatılır: yasak ihlali, ürün amacıyla
çelişen fikir, testsiz davranış değişikliği ya da yeniden yazılması gereken iş.
