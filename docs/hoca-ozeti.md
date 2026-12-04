# Clashless: proje özeti, veri modeli ve sorular

> Bu belge, projeyi bir öğretim üyesine (veritabanı dersi) tanıtmak ve görüş almak için hazırlandı.
> Bir yapay zekâ asistanına doğrudan verilebilir: tüm bilgiler metin olarak burada.

## 1. Proje nedir?

**Clashless**, İstanbul Bilgi Üniversitesi öğrencileri için çakışmasız ders programı planlayıcıdır.

- **Problem:** SIS, ders çakışmasını ancak ders seçildikten sonra gösteriyor. Alttan/üstten ders alan
  öğrenciler uygun section kombinasyonunu elle, deneme-yanılmayla arıyor. (Çıkış noktası: bir öğrencinin
  2026 Güz programında 4 ayrı çakışma, toplam 5 saat.)
- **Çözüm:** Öğrenci almak istediği dersleri seçer. Site seçmeden önce çakışmaları gösterir, tüm uygun
  section kombinasyonlarını tercihlere göre (boş gün, en erken saat, boşlukları azaltma) sıralar. Sığmıyorsa
  nedenini ve "şu ders bırakılırsa N program var" önerisini verir.
- **Ek özellikler:** ders zorluk puanları (ara sınav / final / proje ayrı), öğrencinin SIS "Mevcut Müfredat"
  metnini yapıştırarak geçtiği dersleri gizleme, alttan dersleri otomatik ekleme, ön koşul uyarıları,
  seçmeli paket önerileri. Öğrenci verisi yalnızca tarayıcıda işlenir, hiçbir yere gönderilmez.
- **Durum:** çalışan prototip; 220 birim testi + 4 uçtan uca tarayıcı testi. Hedef: Bahar 2027 ders
  kaydından (18–22 Ocak 2027) önce, 10 Ocak'ta yayında.
- **Teknoloji:** TypeScript, React, Vite, zod (şema doğrulama), Web Worker (arama), Vitest, Playwright,
  GitHub Actions. Statik site; sunucu yok.

## 2. Veri modeli

Her dönemin verisi tek bir doğrulanmış JSON dosyasında tutuluyor. Varlıklar ve ilişkiler bir ilişkisel
şemaya birebir karşılık geliyor; kısıtlar yükleme sırasında denetleniyor.

```mermaid
erDiagram
    DONEM ||--o{ DERS : icerir
    DERS ||--o{ SECTION : "acilir"
    SECTION ||--o{ OTURUM : "yapilir"
    SECTION |o--o{ SECTION : "lab -> teori (parent)"
    DERS ||--o| DERS_DETAYI : "aciklanir"
    DERS_DETAYI ||--o{ DEGERLENDIRME : "notlandirilir"
    DERS ||--o| ZORLUK_PUANI : "puanlanir"
    SECIMLI_LISTE }o--o{ DERS : "kapsar"

    DONEM {
        string id PK "2026-2"
        string etiket "2026-2027 Bahar"
        date guncelleme
    }
    DERS {
        string kod PK "CMPE 351"
        string ad
        number akts
        string on_kosul_ifadesi "(A veya B) ve C"
    }
    SECTION {
        string id PK "CMPE 351.02/0201"
        string kod "02/0201"
        string parent FK "02 (teori) ya da null"
        bool online
    }
    OTURUM {
        int gun "0=Pzt .. 6=Paz"
        int_list saatler "blok baslangici 9..22"
        string derslik
        string_list hocalar
    }
    DERS_DETAYI {
        number ders_yuku_saat "153"
        int ders_yili
        string teori_uygulama "3+2"
        list haftalik_konular
        string politika_metni
    }
    DEGERLENDIRME {
        string tur "Proje / Ara Sinav / Donem Sonu Sinavi"
        int adet
        number yuzde
    }
    ZORLUK_PUANI {
        string kalem
        int puan "1..10"
        string gerekce
        number genel "agirlikli ortalama"
    }
    SECIMLI_LISTE {
        string ad PK "CMPE Fakulte Listesi"
        string_list ders_kodlari
    }
```

Metin olarak:

| Varlık | Anahtar | Önemli alanlar | İlişki |
| --- | --- | --- | --- |
| Dönem | `id` ("2026-2") | etiket, güncelleme tarihi | 1 dönem → N ders |
| Ders | `kod` ("CMPE 351") | ad, AKTS, ön koşul ifadesi | 1 ders → N section; 0..1 detay; 0..1 zorluk |
| Section | `id` ("CMPE 351.02/0201") | kod, `parent`, online | 1 section → N oturum; lab/PS section'ı `parent` ile teori section'ına bağlı (öz-referans) |
| Oturum | — | gün (0–6), saat blokları (9–22), derslik, hocalar | section'a bağlı |
| Ders Detayı | ders kodu | ders yükü (saat), ders yılı, T+U, haftalık konular | 1 detay → N değerlendirme kalemi |
| Değerlendirme | — | tür, adet, yüzde ("Proje 1 %50") | detaya bağlı |
| Zorluk Puanı | ders kodu | kalem başına puan (1–10) + gerekçe, genel puan | derse bağlı |
| Seçmeli Liste | `ad` | ders kodları | ders ile çoktan çoğa |

**Kısıtlar (yükleme sırasında denetlenir):**

- Lab/PS section'ının `parent` değeri aynı dersin bir teori section'ını göstermeli (yabancı anahtar karşılığı).
- Gün 0–6, saat 9–22 aralığında olmalı.
- Dosyanın dönem kimliği birleştirilen dönemle aynı olmalı; başka döneme ait dosya reddedilir.
- Değerlendirme yüzdeleri 0–100.

**Öğrenci verisi modele girmez:** öğrencinin not durumu (SIS "Mevcut Müfredat") yalnızca öğrencinin
tarayıcısında ayrıştırılır; sunucuya gitmez, paylaşım linkine girmez.

## 3. Veri nereden ve nasıl geliyor (ETL)

1. **Kaynak:** üniversitenin herkese açık ECTS kataloğu (`ects.bilgi.edu.tr`): ders programı, ders detayı ve
   seçmeli liste sayfaları.
2. **Çekme:** sayfayı tarayıcıda açan kişi bir yer imine (bookmarklet) tıklar; yalnızca o sayfa okunur,
   bir JSON dosyası iner. Otomatik bot yoktur.
3. **Dönüştürme:** HTML tablodan section, gün, saat, derslik, hoca; dönem ve "All Sections" filtresi
   kontrolü; ön koşul ifadesi ayrıştırma.
4. **Doğrulama ve birleştirme:** şema ve kısıt denetimi; tek dönem dosyası (`public/data/<dönem>.json`).
5. **Sorgu:** tarayıcıda dal-sınır (branch-and-bound) araması: her adımda en kısıtlı ders, ileri kontrol,
   puan alt sınırıyla budama; en fazla 200 program, 1,5 sn süre bütçesi.

**Sorun:** ECTS sitesinin `robots.txt` dosyası `/Course/` yolunu otomatik erişime kapatıyor
(`Disallow: /Course/`). Kurala uymak için veri şu an elle, ders ders alınıyor. Tüm bölümler için bu
yüzlerce sayfa demek. Ayrıca Bahar 2026-2027 programı ECTS'de henüz yayınlanmadı.

## 4. Neden şimdilik veritabanı sunucusu yok?

Ders programı dönemde bir kez değişen, herkesin aynı gördüğü **salt-okunur** bir veri. Bu yüzden tek bir statik
dosya yetiyor: sunucu maliyeti yok, site hızlı, ölçeklenmesi kolay. Bir sonraki aşamada öğrencilerin dersleri
puanlayacağı bir özellik planlanıyor; o noktada yazma, kişi başı tek oy, anonimlik ve kötüye kullanım koruması
gerekeceği için ilişkisel bir veritabanı (örneğin PostgreSQL) devreye girecek.

## 5. Sormak istediklerim

1. **Ders programı verisine resmi bir erişim yolu var mı?** Bilgi İşlem'den dönemlik bir dışa aktarım
   (CSV/JSON/Excel), bir API ya da yavaş ve kendini tanıtan bir script için izin. Kime yazmamı önerirsiniz?
2. **Bilgi İşlem'e yazacağım izin e-postasına göz atıp destek olabilir misiniz?** Taslak hazır; bir öğretim
   üyesinin yönlendirmesi işi hızlandırabilir.
3. **Veri modeli hakkında görüşünüz?** Lab–teori bağını Section üzerinde öz-referans olarak kurdum. Lab ve PS
   ayrı ilişki grupları mı olmalı? Ön koşul ifadesini ("(A veya B) ve C") metin olarak saklayıp çalışma anında
   ayrıştırıyorum; ayrı bir ilişki tablosu (ör. ön koşul grupları) daha mı doğru olur?
4. **Öğrenci puanları aşaması için şema önerisi?** Kişi başı tek puan ile anonimlik birlikte nasıl sağlanır?
   En az 5 puan gelmeden ortalamayı göstermemek yeterli mi?
5. **Bu çalışma bir ders projesi ya da bağımsız çalışma olarak değerlendirilebilir mi?**

---

Clashless resmi bir üniversite aracı değildir; ders saatleri kayıttan önce SIS'ten doğrulanmalıdır.
