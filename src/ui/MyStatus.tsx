import { useId, useMemo, useState } from 'react';
import type { Term } from '../data/schema.ts';
import { parseCurriculum } from '../student/parseCurriculum.ts';
import { programStatus } from '../student/program.ts';
import { curriculumProgress } from '../student/progress.ts';
import { buildStatus } from '../student/status.ts';
import { buildSuggestions } from '../student/suggestions.ts';

interface Props {
  term: Term;
  /** Yüklü müfredat metni ('' = yüklenmedi) */
  text: string;
  remember: boolean;
  inCart: Set<string>;
  onLoad(text: string, remember: boolean): void;
  onClear(): void;
  onAdd(code: string, required: boolean): void;
  /** Ders için ön koşul uyarısı (yoksa null) */
  warnFor?(code: string): string | null;
  /** Örnek dönemde: uydurma öğrencinin müfredat metni ("Örnek öğrenciyle dene") */
  sample?: string;
  /** Ders gösterilen programa sığar mı? (program yoksa verilmez) */
  fits?(code: string): boolean;
  /** "Bölümünü seç": ders durumu yapıştırılmadıysa bölüm müfredatından öneri */
  programChoice?: ProgramChoice | null;
  onProgram?(choice: ProgramChoice | null): void;
}

export interface ProgramChoice {
  programId: string;
  year: number;
  semester: 'GÜZ' | 'BAHAR';
}

export function MyStatus({
  term,
  text,
  remember,
  inCart,
  onLoad,
  onClear,
  onAdd,
  warnFor,
  sample,
  fits,
  programChoice = null,
  onProgram,
}: Props) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [keep, setKeep] = useState(remember);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const program = programChoice ? term.programs?.find((p) => p.id === programChoice.programId) : undefined;
  const fromProgram = !text && program !== undefined;
  const status = useMemo(
    () =>
      text
        ? buildStatus(parseCurriculum(text))
        : program && programChoice
          ? programStatus(program, programChoice.year, programChoice.semester)
          : null,
    [text, program, programChoice],
  );
  const [pickProgram, setPickProgram] = useState('');
  const [pickSem, setPickSem] = useState('');
  /** Seçmeli seçenekleri: programa sığanlar önce, sonra kolaydan zora; puanı olmayanlar sonda. */
  const fitRank = (code: string) => (fits && !fits(code) ? 1 : 0);
  const byEase = (codes: string[]) =>
    [...codes].sort(
      (a, b) =>
        fitRank(a) - fitRank(b) || (diffOf.get(a) ?? 99) - (diffOf.get(b) ?? 99) || a.localeCompare(b, 'tr'),
    );
  const [skipped, setSkipped] = useState<string[]>([]);
  const diffOf = useMemo(
    () => new Map(term.courses.filter((c) => c.difficulty).map((c) => [c.code, c.difficulty!.overall])),
    [term],
  );
  const sugg = useMemo(() => (status ? buildSuggestions(status, term) : null), [status, term]);

  const load = (input: string, rememberIt: boolean) => {
    const rows = parseCurriculum(input);
    if (rows.length === 0) {
      setError(
        "Müfredat satırı bulunamadı. SIS'te Mevcut Müfredat sekmesini açıp tümünü seç (Ctrl+A) ve kopyala.",
      );
      return;
    }
    setError(null);
    onLoad(input, rememberIt);
    const s = buildSuggestions(buildStatus(rows), term);
    s.autoRequired.forEach((code) => onAdd(code, true));
    setDraft('');
  };

  const AddButton = ({ code, required }: { code: string; required: boolean }) => {
    if (inCart.has(code)) return <span className="chip chip-done">✓ {code} sepette</span>;
    const warn = warnFor?.(code) ?? null;
    const d = diffOf.get(code);
    const fit = fits ? fits(code) : null;
    const label = [
      `${code} ekle`,
      d !== undefined ? `zorluk ${d}/10` : null,
      fit === null ? null : fit ? 'programına sığar' : 'programınla çakışır',
      warn,
    ]
      .filter(Boolean)
      .join(', ');
    return (
      <button
        type="button"
        className={`chip${fit === false ? ' chip-clash' : ''}`}
        aria-label={label}
        title={
          [warn, fit === false ? 'Gösterilen programla çakışır' : null].filter(Boolean).join(' · ') ||
          undefined
        }
        onClick={() => onAdd(code, required)}
      >
        {warn && <span aria-hidden="true">⚠ </span>}+ {code}
        {d !== undefined && <span className="chip-diff"> · {d}</span>}
        {fit !== null && <span className="chip-fit">{fit ? ' ✓' : ' ✕'}</span>}
      </button>
    );
  };

  if (!status || !sugg) {
    return (
      <details
        className="mystatus"
        open={open}
        onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
      >
        <summary>Ders durumumu ekle (isteğe bağlı)</summary>
        <p className="muted small">
          Geçtiğin dersleri gizler, kaldığın dersleri otomatik ekler, ön koşulları ve seçmeli boşluklarını
          gösterir. Metin yalnızca bu tarayıcıda işlenir, hiçbir yere gönderilmez.
        </p>
        <label htmlFor={id}>SIS → Öğrenci Bilgileri → Mevcut Müfredat sayfasını yapıştır</label>
        <textarea
          id={id}
          rows={4}
          value={draft}
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => setDraft(e.target.value)}
        />
        <label className="check">
          <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} />
          Bu cihazda hatırla
        </label>
        {error && (
          <p role="alert" className="warn">
            {error}
          </p>
        )}
        <button
          type="button"
          className="secondary"
          onClick={() => load(draft, keep)}
          disabled={!draft.trim()}
        >
          Ders durumumu yükle
        </button>
        {sample && (
          <button type="button" className="link" onClick={() => load(sample, false)}>
            Örnek öğrenciyle dene (uydurma veri)
          </button>
        )}
        {onProgram && (term.programs?.length ?? 0) > 0 && (
          <div className="program-pick">
            <p className="small">
              <b>Yapıştırmak istemiyor musun?</b> Bölümünü ve kaydolacağın dönemi seç; o dönemin derslerini
              önerelim.
            </p>
            <label htmlFor={`${id}-p`}>Bölümün</label>
            <select
              id={`${id}-p`}
              value={pickProgram}
              onChange={(e) => {
                setPickProgram(e.target.value);
                setPickSem(''); // bölümler farklı uzunlukta: dönem seçimi baştan
              }}
            >
              <option value="">Seç…</option>
              {[...term.programs!]
                .sort((a, b) => a.name.localeCompare(b.name, 'tr'))
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
            <label htmlFor={`${id}-s`}>Kaydolacağın dönem</label>
            <select
              id={`${id}-s`}
              value={pickSem}
              disabled={!pickProgram}
              onChange={(e) => setPickSem(e.target.value)}
            >
              <option value="">{pickProgram ? 'Seç…' : 'Önce bölümünü seç'}</option>
              {(term.programs!.find((p) => p.id === pickProgram)?.semesters ?? []).map((s) => (
                <option key={`${s.year}-${s.semester}`} value={`${s.year}-${s.semester}`}>
                  {`${s.year}. yıl ${s.semester === 'GÜZ' ? 'Güz' : 'Bahar'}`}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="secondary"
              disabled={!pickProgram || !pickSem}
              onClick={() => {
                const [y, sem] = pickSem.split('-');
                onProgram({ programId: pickProgram, year: Number(y), semester: sem as 'GÜZ' | 'BAHAR' });
              }}
            >
              Önerileri göster
            </button>
          </div>
        )}
      </details>
    );
  }

  const states = [...status.states.values()];
  const locked = states.filter((s) => s === 'passed-locked').length;
  const failed = states.filter((s) => s === 'failed').length;
  return (
    <section className="mystatus is-loaded" aria-label="Ders durumum">
      {fromProgram ? (
        <>
          <h2>{`${program!.name} · ${programChoice!.year}. yıl ${programChoice!.semester === 'GÜZ' ? 'Güz' : 'Bahar'}`}</h2>
          <p className="muted small">
            Bölüm müfredatından öneri: notların bilinmediği için geçtiğin dersler gizlenmez, alttan dersler
            eklenmez. Ders durumunu yapıştırırsan öneriler sana göre olur.
          </p>
          <button type="button" className="link" onClick={() => onProgram?.(null)}>
            Bölüm seçimini değiştir
          </button>
        </>
      ) : (
        <>
          <h2>Ders durumum</h2>
          <p className="small">
            {locked} ders geçilmiş (aramada gizlendi) · {failed} ders alttan
            {sugg.autoRequired.length > 0 &&
              ` · ${sugg.autoRequired.length} tanesi bu dönem açık, sepete eklendi`}
          </p>
          {(() => {
            const p = curriculumProgress(status);
            if (!p.total) return null;
            const pct = Math.round((p.passed / p.total) * 100);
            return (
              <div className="progress small">
                <label>
                  {`Müfredat ilerlemen: ${p.passed} / ${p.total} kredi (%${pct})`}
                  {p.inProgress > 0 && ` · ${p.inProgress} kredi sürüyor`}
                  <progress max={p.total} value={p.passed} />
                </label>
              </div>
            );
          })()}
        </>
      )}
      {sugg.curriculum.length > 0 && (
        <>
          <h3>Müfredata göre alınmamış</h3>
          <div className="chips">
            {sugg.curriculum.map((code) => (
              <AddButton key={code} code={code} required />
            ))}
          </div>
          {(() => {
            const todo = sugg.curriculum.filter((c) => !inCart.has(c));
            const ok = todo.filter((c) => !warnFor?.(c));
            const blocked = todo.filter((c) => warnFor?.(c));
            return (
              <>
                {ok.length > 1 || (ok.length === 1 && blocked.length > 0) ? (
                  <button
                    type="button"
                    className="link"
                    onClick={() => {
                      ok.forEach((c) => onAdd(c, true));
                      setSkipped(blocked);
                    }}
                  >
                    {`Hepsini ekle (${ok.length} ders)`}
                  </button>
                ) : null}
                {skipped.length > 0 && (
                  <p className="muted small" role="status">
                    {`${skipped.join(', ')} ön koşulu eksik göründüğü için eklenmedi; istersen tek tek ekleyebilirsin.`}
                  </p>
                )}
              </>
            );
          })()}
        </>
      )}
      {sugg.electiveSlots.length > 0 && (
        <>
          <h3>Seçmeli boşlukların</h3>
          <ul className="slots">
            {sugg.electiveSlots.map((e, i) => (
              <li key={`${e.slot}-${i}`}>
                <span>{`${e.slot} (${e.credits} kr)`}</span>
                {!e.known ? (
                  <p className="muted small">Bu listenin dersleri henüz eklenmedi.</p>
                ) : e.options.length === 0 ? (
                  <p className="muted small">Bu dönem uygun ders açılmamış.</p>
                ) : (
                  <div className="chips">
                    {byEase(e.options)
                      .slice(0, 12)
                      .map((code, i) => (
                        <span key={code} className="ease-wrap">
                          <AddButton code={code} required={false} />
                          {i === 0 && diffOf.has(code) && (fits ? fits(code) : true) && (
                            <span className="badge">en kolay</span>
                          )}
                        </span>
                      ))}
                    {e.options.length > 12 && (
                      <span className="muted small">+{e.options.length - 12} ders daha (aramada)</span>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="muted small">Öneri ve uyarılardır; son karar SIS ve danışmanındır.</p>
      {!fromProgram && (
        <button
          type="button"
          className="link"
          onClick={() => {
            setKeep(false);
            onClear();
          }}
        >
          Verilerimi sil
        </button>
      )}
    </section>
  );
}
