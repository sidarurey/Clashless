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

1. `https://ects.bilgi.edu.tr/Course` sayfasında dersi ara ve **Ders Programı** sayfasını aç
   ("All Sections" seçili olmalı, dönem doğru olmalı).
2. Yer imine tıkla → `CMPE_351.schedule.json` gibi bir dosya iner.
3. İnen dosyaları `data-raw/<dönem>/` klasörüne koy (örn. `data-raw/2026-2/`).

Dönem kimliği: akademik yılın ilk yılı + dönem (`1` = Güz, `2` = Bahar). 2026-2027 Bahar → `2026-2`.

## 3. Birleştir

```bash
npm run merge -- --term 2026-2 --label "2026-2027 Bahar"
```

Çıktı: `public/data/2026-2.json` ve `public/data/terms.json`. Hata olursa mesajda ders kodu yazar.
