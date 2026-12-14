# Katkı

Kurallar ve dil: [docs/katki-kurallari.md](docs/katki-kurallari.md). Görev listesi: [docs/gorevler.md](docs/gorevler.md).
Mimari kararlar: [docs/adr/](docs/adr/).

## Yerelde çalıştırma

```bash
npm ci
npm run dev        # http://localhost:5173
npm test           # birim testleri
npm run lint       # eslint + prettier
npm run e2e        # Playwright (ilk seferde: npx playwright install)
```

## Kısa kurallar

- Her değişiklik bir PR; CI (test, e2e, lighthouse) yeşil olmadan birleşmez.
- Gerçek öğrenci verisi, ad ya da öğrenci numarası repoya girmez.
- ECTS ya da SIS'e otomatik istek atan kod eklenmez (bkz. ADR 2).
