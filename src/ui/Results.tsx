import type { Course } from '../data/schema.ts';
import { termLoad } from '../difficulty/estimate.ts';
import type { SolveResult } from '../solver/solve.ts';
import { slotsSentence } from './format.ts';
import { WeeklyGrid } from './WeeklyGrid.tsx';

interface Props {
  result: SolveResult;
  courses: Course[];
  index: number;
  onIndex(i: number): void;
}

export function Results({ result, courses, index, onIndex }: Props) {
  const n = result.schedules.length;
  const i = Math.min(index, n - 1);
  const current = result.schedules[i]!;
  const crossLab = current.options.some((o) => o.crossLab);
  const inSchedule = new Set(current.options.map((o) => o.courseCode));
  const load = termLoad(courses.filter((c) => inSchedule.has(c.code)));
  return (
    <section className="results-panel" aria-live="polite">
      <div className="results-bar">
        <p className="results-count">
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
    </section>
  );
}
