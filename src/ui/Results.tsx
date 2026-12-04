import type { Course } from '../data/schema.ts';
import { termLoad } from '../difficulty/estimate.ts';
import { scheduleToIcs, type TermDates } from '../export/ics.ts';
import type { SolveResult } from '../solver/solve.ts';
import { slotsSentence } from './format.ts';
import { WeeklyGrid } from './WeeklyGrid.tsx';

interface Props {
  result: SolveResult;
  courses: Course[];
  index: number;
  onIndex(i: number): void;
  /** Dönem tarihleri varsa "Takvime aktar" düğmesi çıkar. */
  termDates?: TermDates;
  /** "Bu section dolarsa": section'ı hariç tutup yeniden ara. */
  onExclude?(courseCode: string, sectionId: string): void;
}

function downloadIcs(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const nowStamp = () =>
  new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

export function Results({ result, courses, index, onIndex, termDates, onExclude }: Props) {
  const n = result.schedules.length;
  const i = Math.min(index, n - 1);
  const current = result.schedules[i]!;
  const crossLab = current.options.some((o) => o.crossLab);
  const inSchedule = new Set(current.options.map((o) => o.courseCode));
  const load = termLoad(courses.filter((c) => inSchedule.has(c.code)));
  return (
    <section className="results-panel">
      <div className="results-bar">
        <p className="results-count" aria-live="polite">
          <strong>{n} program bulundu</strong>
          {result.truncated && <span className="muted">İlk {n} program gösteriliyor</span>}
        </p>
        <div className="pager">
          <button type="button" aria-label="Önceki program" disabled={i === 0} onClick={() => onIndex(i - 1)}>
            ‹
          </button>
          <span className="pager-pos">
            {i + 1} / {n}
          </span>
          <button
            type="button"
            aria-label="Sonraki program"
            disabled={i >= n - 1}
            onClick={() => onIndex(i + 1)}
          >
            ›
          </button>
        </div>
      </div>
      {load.workloadHours > 0 && (
        <p className="load">
          Ders yükü: {Math.round(load.workloadHours)} saat
          {load.avgDifficulty !== null && ` · ortalama zorluk ${load.avgDifficulty}/10`}
        </p>
      )}
      {result.complete === false && (
        <p className="note">
          Arama süresi doldu; bulunan en iyi programlar gösteriliyor. Birkaç section sabitlemek aramayı
          hızlandırır.
        </p>
      )}
      {current.droppedCourses.length > 0 && (
        <p className="note">Sığmadığı için bırakıldı: {current.droppedCourses.join(', ')}</p>
      )}
      {current.conflictSlots.length > 0 && (
        <p className="note note-conflict">
          Bu program danışman onayı gerektirir: {slotsSentence(current.conflictSlots)} çakışma var.
        </p>
      )}
      {crossLab && <p className="note">Başka section'ın labı seçildi; hoca onayı gerekir.</p>}
      <WeeklyGrid options={current.options} courses={courses} conflictSlots={current.conflictSlots} />
      <div className="after-grid">
        {termDates && (
          <button
            type="button"
            className="secondary"
            onClick={() =>
              downloadIcs(
                scheduleToIcs(current.options, courses, termDates, nowStamp()),
                'clashless-program.ics',
              )
            }
          >
            Takvime aktar (.ics)
          </button>
        )}
        {onExclude && (
          <div className="plan-b">
            <span className="muted small">Kayıtta bir section dolarsa:</span>
            {current.options.flatMap((o) =>
              o.sectionIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="chip"
                  aria-label={`${id} dolarsa alternatif bul`}
                  onClick={() => onExclude(o.courseCode, id)}
                >
                  {id} ✕
                </button>
              )),
            )}
          </div>
        )}
      </div>
    </section>
  );
}
