# 2. Ders verisi yer imiyle toplanır

**Durum:** kabul edildi

## Bağlam
Ders ve section bilgileri ECTS sayfalarında herkese açık, ancak otomatik istek (bot, tarayıcı betiği)
kullanım koşulları ve sunucu yükü açısından istenmiyor. SIS'e hiç otomatik istek atılmaz.

## Karar
Sayfayı kendi tarayıcısında açan bir kişi yer imine (bookmarklet) tıklar; sayfa JSON olarak indirilir ve
`data-raw/<dönem>/` altına konur. `npm run merge` bu dosyaları doğrulayıp yayın verisine dönüştürür.

## Sonuçlar
- Ağ trafiği normal bir ziyaretten farksız; bot yok.
- Veri, birinin sayfaları gezmesine bağlı; kapsam göstergesi eksik bölümleri gösterir.
- Ayrıntılar: `docs/veri-guncelleme.md`.
