# Zorluk ölçeği

Clashless'taki zorluk puanları **müfredata dayalı tahmindir**: Claude her dersin ECTS detay sayfasını
(haftalık konular, değerlendirme dağılımı, ön koşullar, ders yükü, kaynaklar) okuyup değerlendirme kalemi
başına 1–10 puan ve kısa bir gerekçe yazar. Puanlar `data-raw/<dönem>/difficulty.json` dosyasındadır;
`npm run merge` bunları ders yüküyle birleştirip genel puanı hesaplar.

## Genel puan

```
genel = 0.8 × Σ(kalem puanı × kalem yüzdesi) / Σ(yüzde)  +  0.2 × yük puanı
yük puanı = 1 + 9 × (dersin dönem içindeki ders yükü yüzdeliği)
```

## Kalem puanları

| Puan | Anlamı | Örnek durum |
| --- | --- | --- |
| 1–2 | Çok kolay | Katılım/devamla büyük ölçüde geçilen, ödevleri kısa dersler |
| 3–4 | Kolay | Giriş düzeyi, düzenli çalışana rahat; tanım ve temel uygulama ağırlıklı |
| 5–6 | Orta | Bölüm dersi standardı; birkaç yeni kavram, düzenli pratik gerekir |
| 7–8 | Zor | Soyut ya da birikimli konular, uzun proje, sıkı ön koşul zinciri |
| 9–10 | Çok zor | Bölümün en ağır dersleri; yoğun matematik/teori ya da çok büyük proje |

- **Ara sınav:** ara sınav haftasına kadarki konular (haftalık konu listesinde "Ara Sınav" haftası).
- **Final (Dönem Sonu Sınavı):** ara sınav sonrası konular; final kümülatifse tüm konular.
- **Proje / Ödev / Lab:** iş miktarı (sayısı), teknik derinlik, takım çalışması.

## Öğrenci bilgisi (müfredattan önce gelir)

- **Dil seçmelileri:** devam zorunlu, notlar genelde yüksek, geçmesi kolay → kalemler 2–3, etiket "Devam zorunlu".

Yeni öğrenci bilgisi geldikçe bu listeye eklenir. İleride öğrenci puanları (v2) tahminin önüne geçer.

## Dosya biçimi

```json
[
  {
    "code": "CMPE 351",
    "components": [
      { "type": "Proje", "score": 7, "reason": "Dönem boyu veritabanı tasarım ve SQL projesi." },
      { "type": "Ara Sınav", "score": 5, "reason": "ER modeli ve temel SQL; tanıdık konular." },
      { "type": "Dönem Sonu Sınavı", "score": 6, "reason": "İlişkisel cebir ve normal formlar daha soyut." }
    ],
    "tags": []
  }
]
```

`type` değerleri dersin değerlendirme tablosundaki adlarla aynı olmalıdır.
