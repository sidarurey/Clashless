# Veri güncelleme rehberi

Clashless, ders saatlerini ECTS kataloğundan **insan tetiklemeli** bir yer imi (bookmarklet) ile alır.
Otomatik bot yoktur (`robots.txt` `/Course/` yolunu kapatıyor).

## 1. Yer imini kur (bir kez)

```bash
npm run bookmarklet
```

`dist-tools/bookmarklet.txt` içindeki `javascript:…` metnini kopyala. Tarayıcında yeni bir yer imi oluştur,
adı "Clashless dışa aktar", URL'si bu metin olsun.

## 2. Ders sayfalarını dışa aktar

1. `https://ects.bilgi.edu.tr/Course` sayfasında dersi ara ve **Ders Programı** sayfasını aç.
2. Doğru dönem düğmesinin (örn. `2026/2`) ve **All Sections** görünümünün seçili olduğundan emin ol.
3. Yer imine tıkla → `CMPE_351.schedule.json` gibi bir dosya iner. Dosyada dönem kimliği (`termId`) de yazar.
   Yer imi şu durumlarda dosya indirmez ve nedenini söyler: tek section filtresi açık, dönem okunamadı,
   sayfada ders var ama hiçbiri okunamadı. Bazı paneller okunamazsa dosya iner ama uyarıları gösterir.
3. İnen dosyaları `data-raw/<dönem>/` klasörüne koy (örn. `data-raw/2026-2/`).

Dönem kimliği: akademik yılın ilk yılı + dönem (`1` = Güz, `2` = Bahar). 2026-2027 Bahar → `2026-2`.

### Ders detay sayfası (zorluk ve ön koşul için)

Aynı dersin **Ders Bilgileri** (detay) sayfasını da aç (`/Course/Detail?...`, doğru akademik yıl seçili) ve
yer imine tıkla → `CMPE_351.detail.json` iner. Bu dosya ders yükünü, değerlendirme dağılımını, ön koşulları ve
haftalık konuları içerir. Bunu da aynı `data-raw/<dönem>/` klasörüne koy.

### Seçmeli listeleri

`https://ects.bilgi.edu.tr/Elective` sayfasında program tipini (Lisans) ve bölümü seç, listeyi aç
(örn. "CMPE Fakülte Listesi"). Yer imine tıkla → `CMPE_Fak_lte_Listesi.p1.elective.json` iner. Liste birden çok
sayfaysa yer imi bunu söyler; her sayfayı açıp tekrar tıkla. Genel Eğitim (GE) listeleri için bölüm yerine
"Genel Eğitim Listeleri"ni seç. Listedeki derslerin program ve detay sayfaları da ayrıca dışa aktarılmalıdır.

### Section türleri (lab / PS)

ECTS sayfaları lab ile PS'i ayırmıyor; alt section'lar varsayılan olarak "uygulama" (lab/PS) sayılır. Bir derste hem
lab hem PS zorunluysa, türleri `data-raw/<dönem>/section-kinds.json` dosyasında belirt:

```json
{ "PHYS 101.01/0101": "lab", "PHYS 101.01/0111": "ps" }
```

Çözücü o zaman her türden birer section seçer. Bilinmeyen section ya da geçersiz tür birleştirmede uyarı verir.

## 3. Birleştir

```bash
npm run merge -- --term 2026-2 --label "2026-2027 Bahar" --start 2027-01-25 --end 2027-04-22
```

`--start` / `--end`: dönemin ilk ve son ders günü (akademik takvimden); "Takvime aktar" düğmesi bunlarla çalışır.
`--holidays 2027-03-10,2027-03-11`: ders yapılmayan günler (resmi tatil, bayram); takvim dosyasında bu günlerdeki
dersler atlanır. Tarihleri akademik takvimden kontrol et.
`--dry-run`: hiçbir şeyi `public/data`'ya yazmadan kontrol eder. Her çalıştırma `data-raw/<dönem>/merge-ozet.md`
(ders, section, uyarı, tanınmayan ön koşul özeti) puanı olmayan dersler için `difficulty.todo.json` ve türü belli olmayan alt section'lar için `section-kinds.todo.json` şablonu yazar; hepsi
de git dışıdır.

`--kayit 2027-01-18,2027-01-22`: ders kaydı tarihleri; sitenin üstünde "kayda N gün kaldı" yazar. `--kayit-saat 10:00` (isteğe
bağlı): ilk gün açılış saati; geri sayım saati de söyler.
`--ekle-birak 2027-01-25,2027-01-29` (isteğe bağlı): ekle-bırak haftası; kayıt bitince geri sayım ekle-bırakı söyler.

Birleştirme sonunda **tutarlılık uyarıları** da yazılır: aynı saatte aynı derslikte iki ders ya da aynı hoca
iki farklı derslikte. Çapraz listelenen dersler (bir ders iki kodla) bilinçli olabilir; diğerleri ECTS'te
yanlış girilmiş saat olabilir, sitede yayınlamadan önce bak.

İlk gerçek dönem birleştirildiğinde **örnek dönem** (`demo`) dönem listesinden kendiliğinden çıkar; dosyası
(`public/data/demo.json`) paylaşılmış örnek linkleri bozulmasın diye kalır. Örnek dönemi değiştirmek için
`tools/demo/build-demo.ts` düzenlenip `npm run demo` çalıştırılır (test, dosyanın güncel olduğunu kontrol eder).

Çıktı: `public/data/2026-2.json` ve `public/data/terms.json`. Hata olursa mesajda ders kodu yazar.
Başka döneme ait bir dosya (`termId` ≠ `--term`) ya da başka akademik yıla ait detay dosyası birleştirmeyi
durdurur. Detay dosyası olmayan dersler ve eksik liste sayfaları için uyarı verilir.
Zorluk puanları `data-raw/<dönem>/difficulty.json` dosyasından okunur ([ölçek](zorluk-olcegi.md)).

## Bölüm müfredatları ("Bölümünü seç")

Ders durumunu yapıştırmayan öğrenci bölümünü ve kaydolacağı dönemi seçip öneri alır. Veri:
`data-raw/<dönem>/programs.json`, birleştirmede doğrulanıp dönem dosyasına eklenir. Biçim:

```json
[
  {
    "id": "cmpe",
    "name": "Bilgisayar Mühendisliği",
    "faculty": "Mühendislik ve Doğa Bilimleri",
    "semesters": [
      { "year": 2, "semester": "BAHAR", "items": [{ "item": "CMPE 212", "credits": 6 }, { "item": "CMPE Fakülte Listesi", "credits": 6 }] }
    ]
  }
]
```

Seçmeli boşluk adları (`CMPE Fakülte Listesi`) seçmeli liste dosyalarındaki adlarla aynı olmalı. Kaynak, ECTS'teki
herkese açık bölüm müfredatı sayfası. Yer imi bu sayfayı henüz okumuyor: ilk gerçek sayfa örneğiyle ayrıştırıcı
eklenecek; o zamana kadar dosya elle hazırlanabilir.

## 4. Yayınla

Site Vercel'de (`clashless.vercel.app`, proje `sidarurey/clashless`, Hobby planı). Vercel GitHub uygulaması
yalnızca bu repoya erişir. `main` dalına her `git push` otomatik yeni yayın başlatır; yeni veri dosyalarını
commit'leyip göndermek yeterlidir. Veri dosyaları `no-cache` ile sunulur (`vercel.json`), öğrenciler yeni veriyi
hemen görür; site açıksa "yeni sürüm hazır — Yenile" notu çıkar.
