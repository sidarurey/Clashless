# 1. Sunucusuz mimari

**Durum:** kabul edildi

## Bağlam
Öğrenci verisi (alınan dersler, notlar, sepet) kişiseldir. Bir sunucu bu veriyi tutarsa gizlilik, güvenlik ve
bakım yükü doğar; proje tek kişilik ve ücretsiz barındırmada çalışmalı.

## Karar
Uygulama statik bir sitedir (Vite + React). Dönem verisi derleme anında `public/data/` altına JSON olarak konur;
program arama tarayıcıda bir Web Worker'da yapılır; öğrenci verisi yalnız tarayıcıda (localStorage) kalır.
Paylaşım linki durumu URL'nin `#` kısmında taşır, sunucuya gitmez.

## Sonuçlar
- Sunucu yok, hesap yok, kişisel veri sızıntısı riski küçük.
- Veri güncellemesi yeni bir yayın gerektirir.
- Cihazlar arası eşitleme yalnız link ve dışa/içe aktarma ile olur.
