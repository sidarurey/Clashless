/** K-084: kısa terimler sözlüğü (section, paket, lab/PS, alttan, seçmeli kalemi). */
const TERMS: [string, string][] = [
  ['Section', 'Dersin belirli gün ve saatteki şubesi (ör. CMPE 351.01).'],
  ['Lab / PS', "Teori section'ına bağlı uygulama saati. Başka section'ın labını almak hoca onayı ister."],
  ['Paket', "SIS'in dönemin derslerini birlikte sunduğu grup; alttan derslerden sonra gelir."],
  ['Alttan', 'Kaldığın ve yeniden alman gereken ders; SIS bunları önce aldırır.'],
  ['Seçmeli kalemi', 'Müfredatta bir seçmeli dersle doldurulan boşluk; listedeki derslerden biri gelir.'],
];

export function Glossary() {
  return (
    <details className="glossary small">
      <summary>Terimler</summary>
      <dl>
        {TERMS.map(([t, d]) => (
          <div key={t}>
            <dt>{t}</dt>
            <dd>{d}</dd>
          </div>
        ))}
      </dl>
      <p>
        <a href="/sss.html">Daha fazlası: Sık sorulanlar</a>
      </p>
    </details>
  );
}
