import type { Course } from '../data/schema.ts';
import type { Schedule } from '../solver/solve.ts';
import { scheduleKey, scheduleStats } from '../solver/stats.ts';
import { hourLabel } from './format.ts';

interface Props {
  schedules: Schedule[];
  courses: Course[];
  onClose(): void;
  /** Sütundaki programı göster */
  onPick(key: string): void;
}

/** Favori programları yan yana: özet ölçüler ve yalnız o programda olan section'lar. */
export function Compare({ schedules, courses, onClose, onPick }: Props) {
  const cols = schedules.slice(0, 3);
  const stats = cols.map((s) => scheduleStats(s.options, courses));
  const ids = cols.map((s) => new Set(s.options.flatMap((o) => o.sectionIds)));
  const only = ids.map((set, i) =>
    [...set].filter((id) => ids.every((other, j) => j === i || !other.has(id))).sort(),
  );
  const row = (label: string, cells: string[]) => (
    <tr>
      <th scope="row">{label}</th>
      {cells.map((c, i) => (
        <td key={i}>{c}</td>
      ))}
    </tr>
  );
  return (
    <section className="compare" aria-label="Karşılaştırma">
      <div className="compare-head">
        <h2>Favorileri karşılaştır</h2>
        {schedules.length > 3 && <span className="muted small">İlk 3 favori gösteriliyor</span>}
        <button type="button" className="icon" aria-label="Karşılaştırmayı kapat" onClick={onClose}>
          ×
        </button>
      </div>
      <div className="compare-wrap">
        <table>
          <caption className="sr-only">Program karşılaştırma</caption>
          <thead>
            <tr>
              <th scope="col">
                <span className="sr-only">Ölçü</span>
              </th>
              {cols.map((s, i) => (
                <th key={i} scope="col">
                  <button type="button" className="link" onClick={() => onPick(scheduleKey(s))}>
                    {`Favori ${i + 1}`}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {row(
              'Haftalık ders saati',
              stats.map((x) => String(x.weeklyHours)),
            )}
            {row(
              'Kampüs günü',
              stats.map((x) => String(x.days)),
            )}
            {row(
              'Boş saat',
              stats.map((x) => String(x.gapHours)),
            )}
            {row(
              'Saat aralığı',
              stats.map((x) =>
                x.earliest !== null && x.latestEnd !== null
                  ? `${hourLabel(x.earliest)}–${hourLabel(x.latestEnd)}`
                  : '—',
              ),
            )}
            {row(
              'AKTS',
              stats.map((x) => String(x.ects)),
            )}
            {row(
              'Çakışma (saat)',
              cols.map((s) => String(s.conflictSlots.length)),
            )}
            {row(
              'Yalnız bu programda',
              only.map((list) => list.join(', ') || '—'),
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
