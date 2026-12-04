import { useState } from 'react';
import type { DifficultyEstimate } from '../data/schema.ts';

const LABEL: Record<string, string> = { 'Ara Sınav': 'Ara sınav', 'Dönem Sonu Sınavı': 'Final' };
const label = (type: string) => LABEL[type] ?? type;

export function DifficultyBadge({ difficulty }: { difficulty?: DifficultyEstimate }) {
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
          <p className="muted small">
            Kaynak: Clashless, dersin ECTS müfredatından tahmin etti (haftalık konular, not dağılımı, ön
            koşullar, ders yükü; yapay zekâ desteğiyle). Ders içeriğinin zorluğudur; hocayı ya da section'ı
            değerlendirmez, öğrenci görüşü değildir. <a href="/zorluk.html">Nasıl hesaplanıyor?</a>
          </p>
        </div>
      )}
    </div>
  );
}
