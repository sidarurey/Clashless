import { useState } from 'react';
import type { DifficultyEstimate } from '../data/schema.ts';

const LABEL: Record<string, string> = { 'Ara Sınav': 'Ara sınav', 'Dönem Sonu Sınavı': 'Final' };
const label = (type: string) => LABEL[type] ?? type;

/** Her zorluk puanının yanında, tıklamadan görünen kaynak notu. İzin e-postasında bu cümle birebir alıntılanır. */
const formatIsoDate = (iso: string) => {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const DIFFICULTY_NOTE =
  "Ders müfredatından tahmin; hocayı ya da section'ı değerlendirmez, öğrenci görüşü değildir.";
export const SAMPLE_DIFFICULTY_NOTE = 'Örnek puan: bu dönem gerçek değil, puan uydurmadır.';

export function DifficultyBadge({
  difficulty,
  date,
}: {
  difficulty?: DifficultyEstimate;
  /** K-035: puanların hazırlandığı tarih (YYYY-AA-GG) */
  date?: string;
}) {
  const [open, setOpen] = useState(false);
  if (!difficulty) return <span className="diff diff-none">Zorluk: veri yok</span>;
  const level = difficulty.overall >= 7 ? 'hard' : difficulty.overall >= 4 ? 'mid' : 'easy';
  const summary = [
    `Zorluk ${difficulty.overall}/10`,
    ...difficulty.components.map((c) => `${label(c.type)} ${c.score}`),
  ].join(' · ');
  return (
    <div className="diff-wrap">
      <button
        type="button"
        className={`diff diff-${level}`}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {summary}
      </button>
      <p className="diff-source muted small">
        {difficulty.source === 'ornek' ? SAMPLE_DIFFICULTY_NOTE : DIFFICULTY_NOTE}
        {date && difficulty.source !== 'ornek' && ` Puan tarihi: ${formatIsoDate(date)}.`}
      </p>
      {open && (
        <div className="diff-detail">
          <ul>
            {difficulty.components.map((c) => (
              <li key={c.type}>
                <b>
                  {label(c.type)} {c.score}/10
                </b>
                {c.percent > 0 && <span className="muted"> (notun %{c.percent}'i)</span>}
                <br />
                <span>{c.reason}</span>
              </li>
            ))}
          </ul>
          {difficulty.tags.length > 0 && (
            <p className="tags">
              {difficulty.tags.map((t) => (
                <span key={t} className="badge">
                  {t}
                </span>
              ))}
            </p>
          )}
          {difficulty.source === 'ornek' ? (
            <p className="muted small">Örnek veri; gerekçeler gerçek ders değerlendirmesi değildir.</p>
          ) : (
            <p className="muted small">
              Kaynak: Clashless, dersin ECTS müfredatından tahmin etti (haftalık konular, not dağılımı, ön
              koşullar, ders yükü; yapay zekâ desteğiyle). Ders içeriğinin zorluğudur; hocayı ya da section'ı
              değerlendirmez, öğrenci görüşü değildir. <a href="/zorluk.html">Nasıl hesaplanıyor?</a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
