# Çakışmasın

İstanbul Bilgi Üniversitesi öğrencileri için **çakışmasız ders programı planlayıcı**.

> ⚠️ Resmi değildir. Ders saatlerini kayıttan önce SIS'ten doğrulayın.

## Problem

SIS, ders çakışmasını ancak ders seçildikten sonra gösteriyor. Alttan/üstten ders alan öğrenciler uygun
şube kombinasyonunu elle, deneme-yanılmayla arıyor. Çakışmasın, almak istediğin dersleri seçtiğinde
**seçmeden önce** çakışmaları gösterir ve tüm uygun programları tercihlerine göre sıralar.

## Veri etiği

Ders saatleri üniversitenin herkese açık ECTS kataloğundan alınır. Sitenin `robots.txt` kuralına uyulur:
otomatik bot yoktur; veri, sayfayı tarayıcıda açan bir kişinin tıkladığı bir yer imi (bookmarklet) ile
ders ders kaydedilir. Kişisel veri toplanmaz.

## Yerelde çalıştırma

```bash
npm install
npm run dev
```

Testler: `npm test` · Lint: `npm run lint` · Build: `npm run build`

## Lisans

MIT
