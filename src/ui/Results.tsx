import type { Course } from '../data/schema.ts';
import { termLoad } from '../difficulty/estimate.ts';
import { useState } from 'react';
import { advisorText } from '../export/advisor.ts';
import { scheduleToIcs, type TermDates } from '../export/ics.ts';
import { gridLayout, renderPng } from '../export/png.ts';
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
  /** "2026-2027 Bahar" — danışman metni ve resim başlığı */
  termLabel?: string;
  /** Hariç tutulan section'lar ve geri alma (M15) */
  excluded?: { courseCode: string; sectionId: string }[];
  onUnexclude?(courseCode: string, sectionId: string): void;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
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

export function Results({
  result,
  courses,
  index,
  onIndex,
  termDates,
  onExclude,
  termLabel = '',
  excluded = [],
  onUnexclude,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [pngError, setPngError] = useState<string | null>(null);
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
        <button
          type="button"
          className="secondary"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(advisorText(current, courses, termLabel));
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              window.prompt('Bu metni kopyala:', advisorText(current, courses, termLabel));
            }
          }}
        >
          {copied ? 'Kopyalandı' : 'Danışman için metni kopyala'}
        </button>
        <button
          type="button"
          className="secondary"
          onClick={async () => {
            try {
              setPngError(null);
              const blob = await renderPng(
                gridLayout(current.options, courses, current.conflictSlots),
                termLabel || 'Ders programı',
              );
              download(blob, 'clashless-program.png');
            } catch (e) {
              setPngError(e instanceof Error ? e.message : 'Resim oluşturulamadı.');
            }
          }}
        >
          Resim olarak indir (PNG)
        </button>
        {pngError && <p className="warn">{pngError}</p>}
        {termDates && (
          <button
            type="button"
            className="secondary"
            onClick={() =>
              download(
                new Blob([scheduleToIcs(current.options, courses, termDates, nowStamp())], {
                  type: 'text/calendar;charset=utf-8',
                }),
                'clashless-program.ics',
              )
            }
          >
            Takvime aktar (.ics)
          </button>
        )}
        {excluded.length > 0 && onUnexclude && (
          <div className="plan-b">
            <span className="muted small">Hariç tutulanlar:</span>
            {excluded.map((x) => (
              <button
                key={x.sectionId}
                type="button"
                className="chip"
                aria-label={`${x.sectionId} hariç tutmayı geri al`}
                onClick={() => onUnexclude(x.courseCode, x.sectionId)}
              >
                {x.sectionId} ↺
              </button>
            ))}
          </div>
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
