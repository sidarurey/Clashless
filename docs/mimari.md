# Clashless mimarisi ve çözücü

Bu belge Clashless'ın nasıl çalıştığını ve neden böyle kurulduğunu anlatır. Kısa sürüm README'de.

## Genel yapı

```
ECTS (herkese açık) ──yer imi, öğrenci tıklar──▶ data-raw/<dönem>/*.json
                                                      │ npm run merge (doğrulama, zorluk, ön koşul, tutarlılık)
                                                      ▼
                                           public/data/<dönem>.json  ── Vercel (statik, no-cache)
                                                      │ fetch (Service Worker: önce ağ, yoksa önbellek)
                                                      ▼
 React arayüzü ── sepet + tercihler ──▶ Web Worker: çözücü ──▶ programlar / "neden olmuyor?" açıklaması
       │
       └─ öğrencinin ders durumu (SIS'ten yapıştırılan metin) yalnızca tarayıcıda işlenir
```

- **Sunucu yok.** Bütün hesap tarayıcıda. Veri, dönemde bir kez hazırlanan statik bir JSON dosyası.
  Bunun üç faydası var: maliyet sıfır, kayıt günü yük altında çökecek bir sunucu yok, öğrenci verisi hiçbir
  yere gitmiyor.
- **Veri toplama kurala uygun.** ECTS'in `robots.txt` dosyası `/Course/` sayfalarını otomatik erişime kapatıyor.
  Bu yüzden bot yok: sayfayı tarayıcıda açan bir kişi yer imine (bookmarklet) tıklar, sayfa JSON olarak
  kaydedilir. Yer imi yanlış dönemi ya da süzülmüş sayfayı reddeder.
- **Birleştirme her şeyi bir kez doğrular** (`tools/merge-term.ts`): şema (zod), dönem ve akademik yıl
  eşleşmesi, ön koşulların ifade ağacına çevrilmesi, zorluk puanlarının not ağırlıklarıyla birleştirilmesi,
  seçmeli liste sayfalarının eksiksizliği, derslik ve hoca çakışması denetimi.

## Çözücü (`src/solver/`)

![Çözücü akışı: sepet → seçenekler → ön süzme → dal-sınır arama → budama → puan → sonuç ya da tanı](img/cozucu.svg)

Sorun: her dersten bir section takımı (teori + varsa kendi lab/PS'i) seçip haftaya çakışmadan yerleştirmek ve
öğrencinin tercihlerine göre en iyi programları bulmak. Bu bir kısıt sağlama problemi. Dersler 5–8, her
dersin 1–10 seçeneği olunca kombinasyon sayısı milyonlara çıkabiliyor.

1. **Hafta = bit maskesi.** Her gün 09:00–22:00 arası 14 bit (`Uint16Array(7)`). İki seçeneğin çakışması
   tek bir `AND` işlemi; çakışan saat sayısı da bit sayımı.
2. **Seçenekler önceden hazırlanır** (`options.ts`): teori + her türden (lab, PS) bir alt section; kendi
   teorisiyle çakışan ya da birbiriyle çakışan alt section'lar baştan elenir. Tercihler (boş gün, en erken
   saat, meşgul saatler, sabitlenen ya da hariç tutulan section) de burada süzülür.
3. **Dal-sınır geri izleme** (`solve.ts`):
   - Her adımda **en az seçeneği kalan ders** yerleştirilir (MRV). Bir ders hiçbir yere sığmıyorsa dal hemen
     kesilir (ileri kontrol).
   - Seçenekler artış maliyetine göre denenir; iyi programlar erken bulunur.
   - **Alt sınır:** şu ana kadarki çakışma + kalan her dersin en az ekleyeceği çakışma + kampüs günü.
     Liste doluyken bu sınır en kötü programdan iyi değilse dal budanır.
   - İki geçiş: önce çakışmasız programlar, sonra (izin verildiyse) en az bir saat çakışanlar.
   - Puan (küçük iyi): boşluk saati × 3 + kampüs günü × (2 ya da 8) + çakışma saati × 10.
4. **Süre bütçesi** 1,5 sn ve tamamı Web Worker'da; arayüz donmaz. Süre dolarsa "bulunan en iyiler" dürüstçe
   söylenir, "sığmıyor" denmez. İsteğe bağlı dersler sığmazsa en az sayıda ders bırakılarak tekrar aranır.
5. **"Neden olmuyor?"** (`diagnose.ts`): her ders çifti için en az çakışan kombinasyon, "şu ders bırakılırsa N
   program var" ve "şu tercih kapatılırsa N program var" önerileri (ortak süre bütçesiyle).

Doğruluk: rastgele 1200 örnekte kaba kuvvet aramasıyla aynı sonucu verdiği bağımsız bir incelemede sınandı.
1500 derslik sahte dönemde arama ve 7 derslik çözüm milisaniyeler içinde biter (`src/perf.test.ts`).

## Öğrenci durumu (`src/student/`)

- SIS'in "Mevcut Müfredat" sayfası her öğrenciye kendi bölümünün müfredatını gösterir; yapıştırılan metin
  satırlara ayrılır. Bölümü tahmin etmeye gerek yoktur.
- Not kuralları: C ve üstü tekrar alınamaz (gizlenir), C-/D+/D tekrar alınabilir, F alttan (sepete zorunlu
  eklenir), IP sürüyor.
- Ön koşullar "ve/veya/parantez" ifadesi olarak ağaçla değerlendirilir; bilinmeyen koşullar ("bölüm onayı")
  uyarı olarak gösterilir, engel olmaz.
- Yapıştırmak istemeyen öğrenci bölümünü ve dönemini seçer; o dönemin zorunluları ve seçmelileri önerilir.

## Gizlilik ve güvenlik

- Ders durumu yalnız tarayıcıda; "Bu cihazda hatırla" seçilmezse diske de yazılmaz. Paylaşım linkine, kayıtlı
  planlara ve analitiğe girmez (analitiğe giden adresten `#…` kısmı silinir).
- Cihazdaki kayıt (`clashless:v1`) açılışta zod ile alan alan doğrulanır (`src/state/restore.ts`): bozuk alan
  varsayılana döner, bozuk sepet öğesi ya da plan atılır, sağlam alanlar kalır.
- Paylaşım linki sürümlüdür (`v: 1`); yeni alanlar isteğe bağlı eklenir. Sabit eski linkler
  (`src/state/urlState.compat.test.ts`) her değişiklikte açılmaya devam etmeli.
- Analitik çerezsiz: Vercel Web Analytics (ziyaret) ve Speed Insights (açılış hızı).
- Yazı tipi siteden yüklenir (Google'a istek gitmez). Sıkı CSP ve güvenlik başlıkları (`vercel.json`).

## Kalite

- TypeScript strict, ESLint + Prettier.
- Ana paket küçük tutulur: QR, resim (PNG) ve takvim (.ics) dışa aktarması ayrı parçalardır, düğmeye basınca
  yüklenir (çevrim dışı da önbellekte hazırdır).
- Vitest ile 400+ birim/bileşen testi; Playwright ile masaüstü, telefon (Pixel 7) ve 320 px ekranda uçtan uca
  testler, gerçek dokunma olayları, çevrim dışı (Service Worker) davranışı ve axe erişilebilirlik denetimi.
- Örnek öğrenci akışı masaüstü ve telefonda SIS müfredatını yükleme, önerilen dersleri ekleme, programı açma ve
  kayıt gününde ders ekleme işaretini kullanma adımlarını kapsar.
- Axe denetimi ana akışa ek olarak ders ayrıntısı, açık tercihler, karşılaştırma ve kayıt günü penceresini kapsar.
- Her değişiklik GitHub Actions'ta test edilir; `main`'e gelen her commit Vercel'de otomatik yayınlanır.
  PR dalları Vercel'de yayınlanmaz (`vercel.json` `git.deploymentEnabled` + `ignoreCommand`): ücretsiz planın günlük
  yayın sınırı yalnız `main` için harcanır; PR'lar GitHub Actions'ta sınanır.
- Her aşamanın sonunda bağımsız kod incelemesi; bulgular önce testle (kırmızı), sonra düzeltmeyle (yeşil) kapatılır.
