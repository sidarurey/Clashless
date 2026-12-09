import { useId, useMemo, useState } from 'react';
import type { Term } from '../data/schema.ts';
import { semesterLabel } from '../data/termLabel.ts';
import { parseCurriculum } from '../student/parseCurriculum.ts';
import { programStatus } from '../student/program.ts';
import { curriculumProgress } from '../student/progress.ts';
import { buildStatus } from '../student/status.ts';
import { statusTableRows } from '../student/table.ts';
import { searchKey } from './format.ts';
import { tip } from './tip.ts';
import {
  assignSlots,
  buildSuggestions,
  requiredRetakes,
  type ElectiveSlotSuggestion,
} from '../student/suggestions.ts';

interface Props {
  term: Term;
  /** Yüklü müfredat metni ('' = yüklenmedi) */
  text: string;
  remember: boolean;
  inCart: Set<string>;
  onLoad(text: string, remember: boolean): void;
  onClear(): void;
  onAdd(code: string, required: boolean): void;
  /** "Önerilenlerle program kur" sonrası: Program bölümüne git */
  onBuilt?(): void;
  /** Ders için ön koşul uyarısı (yoksa null) */
  warnFor?(code: string): string | null;
  /** Örnek dönemde: uydurma öğrencinin müfredat metni ("Örnek öğrenciyle dene") */
  sample?: string;
  /** Ders gösterilen programa sığar mı? (program yoksa verilmez) */
  fits?(code: string): boolean;
  /** "Bölümünü seç": ders durumu yapıştırılmadıysa bölüm müfredatından öneri */
  programChoice?: ProgramChoice | null;
  onProgram?(choice: ProgramChoice | null): void;
  /** Dolu seçmeli boşluğunda dersi değiştir (her boşluğa tek ders) */
  onSwap?(from: string, to: string): void;
}

export interface ProgramChoice {
  programId: string;
  year: number;
  semester: 'GÜZ' | 'BAHAR';
}

/** G-162: yapıştırma üst sınırı (karakter) */
const MAX_PASTE = 200 * 1024;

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
  onSwap,
  onBuilt,
}: Props) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [programQuery, setProgramQuery] = useState('');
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
  const nameOf = useMemo(() => new Map(term.courses.map((c) => [c.code, c.name])), [term]);
  const ectsOf = useMemo(
    () => new Map(term.courses.filter((c) => c.ects).map((c) => [c.code, c.ects!])),
    [term],
  );
  const diffOf = useMemo(
    () => new Map(term.courses.filter((c) => c.difficulty).map((c) => [c.code, c.difficulty!.overall])),
    [term],
  );
  const sugg = useMemo(() => (status ? buildSuggestions(status, term) : null), [status, term]);

  const load = (input: string, rememberIt: boolean) => {
    // G-162: aşırı büyük yapıştırma (yanlış sayfa ya da tüm site) tarayıcıyı yormasın
    if (input.length > MAX_PASTE) {
      setError(
        `Yapıştırılan metin çok uzun (${Math.round(input.length / 1024)} KB; sınır 200 KB). Yalnız Mevcut Müfredat sekmesini kopyala.`,
      );
      return;
    }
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

  const AddButton = ({
    code,
    required,
    withName = false,
  }: {
    code: string;
    required: boolean;
    withName?: boolean;
  }) => {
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
        {...tip([warn, fit === false ? 'Gösterilen programla çakışır' : null].filter(Boolean).join(' · '))}
        onClick={() => onAdd(code, required)}
      >
        {warn && <span aria-hidden="true">⚠ </span>}+ {code}
        {d !== undefined && <span className="chip-diff"> · {d}</span>}
        {fit !== null && <span className="chip-fit">{fit ? ' ✓' : ' ✕'}</span>}
        {withName && nameOf.get(code) && (
          <span className="chip-name" title={nameOf.get(code)}>
            {nameOf.get(code)}
          </span>
        )}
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
        {/* K-095: yüklemeden önce ne tanındığı (yalnız tarayıcıda) */}
        {draft.trim() && draft.length <= MAX_PASTE && (
          <p className="muted small" role="status" data-testid="paste-preview">
            {(() => {
              const rows = parseCurriculum(draft);
              const courses = rows.filter((r) => !r.isElectiveSlot).length;
              return rows.length
                ? `${rows.length} müfredat satırı tanındı (${courses} ders, ${rows.length - courses} seçmeli kalemi).`
                : 'Henüz müfredat satırı tanınmadı.';
            })()}
          </p>
        )}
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
            <label htmlFor={`${id}-q`}>Bölüm ara</label>
            <input
              id={`${id}-q`}
              type="search"
              value={programQuery}
              placeholder="Ör. bilgisayar"
              onChange={(e) => setProgramQuery(e.target.value)}
            />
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
              {(() => {
                const shown = [...term.programs!]
                  .filter((p) => p.id === pickProgram || searchKey(p.name).includes(searchKey(programQuery)))
                  .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
                const opt = (p: (typeof shown)[number]) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                );
                // G-072: fakülte bilgisi varsa optgroup ile grupla
                if (!shown.some((p) => p.faculty)) return shown.map(opt);
                const groups = new Map<string, typeof shown>();
                for (const p of shown) {
                  const f = p.faculty ?? 'Diğer';
                  groups.set(f, [...(groups.get(f) ?? []), p]);
                }
                return [...groups.entries()]
                  .sort((a, b) => a[0].localeCompare(b[0], 'tr'))
                  .map(([f, list]) => (
                    <optgroup key={f} label={f}>
                      {list.map(opt)}
                    </optgroup>
                  ));
              })()}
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
                  {semesterLabel(s.year, s.semester)}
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
  const failed = requiredRetakes(status).size;
  const allSlots = [...sugg.electiveSlots, ...sugg.improvable];
  const filled = assignSlots(allSlots, [...inCart]);
  const renderSlot = (e: ElectiveSlotSuggestion, i: number, note?: string) => {
    const has = filled[i];
    const sorted = byEase(e.options);
    return (
      <li key={`${e.slot}-${i}`}>
        <span>{`${e.slot} (${e.credits} kr)`}</span>
        {note && <p className="muted small">{note}</p>}
        {!e.known ? (
          <p className="muted small">Bu listenin dersleri henüz eklenmedi.</p>
        ) : e.options.length === 0 ? (
          <p className="muted small">Bu dönem uygun ders açılmamış.</p>
        ) : has ? (
          <>
            <p className="small">
              <span className="chip chip-done">{`✓ ${has} bu boşluğu dolduruyor`}</span>
            </p>
            {ectsOf.has(has) && ectsOf.get(has)! < e.credits && (
              <p className="small warn" data-testid="credit-mismatch">
                {`Boşluk ${e.credits} kr, ${has} ${ectsOf.get(has)} kr: kalan ${e.credits - ectsOf.get(has)!} kr için danışmanına sor.`}
              </p>
            )}
            {onSwap && (
              <div className="chips">
                <span className="muted small">Değiştir:</span>
                {sorted
                  .filter((code) => !inCart.has(code))
                  .slice(0, 6)
                  .map((code) => (
                    <button
                      key={code}
                      type="button"
                      className="chip"
                      aria-label={`${code} ile değiştir${diffOf.has(code) ? `, zorluk ${diffOf.get(code)}/10` : ''}`}
                      onClick={() => onSwap(has, code)}
                    >
                      ⇄ {code}
                      {diffOf.has(code) && <span className="chip-diff"> · {diffOf.get(code)}</span>}
                    </button>
                  ))}
              </div>
            )}
          </>
        ) : (
          <div className="chips">
            {sorted.slice(0, 12).map((code, j) => (
              <span key={code} className="ease-wrap">
                <AddButton code={code} required={false} withName />
                {j === 0 && diffOf.has(code) && (fits ? fits(code) : true) && (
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
    );
  };
  return (
    <section className="mystatus is-loaded" aria-label="Ders durumum">
      {fromProgram ? (
        <>
          <h2>{`${program!.name} · ${semesterLabel(programChoice!.year, programChoice!.semester)}`}</h2>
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
            // G-073: alttan + müfredat zorunluları + her boş seçmeli kalemi (kalem kredisiyle)
            const codes = [...new Set([...sugg.autoRequired, ...sugg.curriculum])];
            const known = codes.filter((c) => ectsOf.has(c));
            const total =
              known.reduce((n, c) => n + ectsOf.get(c)!, 0) +
              sugg.electiveSlots.reduce((n, e) => n + e.credits, 0);
            if (total === 0) return null;
            return (
              <p className="small" data-testid="suggested-ects">
                {`Önerilenlerin toplamı ≈ ${total} AKTS`}
                {known.length < codes.length && ' (AKTS bilgisi olmayan dersler hariç)'}
              </p>
            );
          })()}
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
                {/* K-025: kalan kredi */}
                <p data-testid="credits-left">
                  {`Kalan: ${Math.round((p.total - p.passed - p.inProgress) * 10) / 10} kredi`}
                  {p.inProgress > 0 &&
                    ` (sürenler geçilirse; geçilmezse ${Math.round((p.total - p.passed) * 10) / 10})`}
                </p>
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
                      onBuilt?.();
                    }}
                  >
                    {`Önerilenlerle program kur (${ok.length} ders)`}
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
      {sugg.notOffered.length > 0 && (
        <p className="muted small" data-testid="not-offered">
          {`Bu dönem açılmayan zorunlu dersler: ${sugg.notOffered.join(', ')}. Bir sonraki dönemi bekle ya da danışmanına sor.`}
        </p>
      )}
      {sugg.electiveSlots.length > 0 && (
        <>
          <h3>Seçmeli boşlukların</h3>
          {/* K-029: hangi ders hangi boşluğu dolduruyor */}
          <ul className="small slot-map" data-testid="slot-map">
            {sugg.electiveSlots.map((e, i) => (
              <li key={`${e.slot}-${i}`}>{`${e.slot} → ${filled[i] ?? 'boş'}`}</li>
            ))}
          </ul>
          {(() => {
            // G-080: programa sığan, zorluğu bilinen en kolay 3 seçmeli
            const all = [...new Set(sugg.electiveSlots.flatMap((e) => e.options))].filter(
              (c) => !inCart.has(c) && diffOf.has(c) && (!fits || fits(c)),
            );
            const top = byEase(all).slice(0, 3);
            return top.length > 0 ? (
              <p className="small" data-testid="top-easy">
                {`Programına sığan en kolay ${top.length} seçmeli: ${top.map((c) => `${c} (${diffOf.get(c)}/10)`).join(', ')}`}
              </p>
            ) : null;
          })()}
          <p className="muted small">
            Her boşluğa bir ders: aynı liste başka dönemde de varsa o ayrı bir hak.
          </p>
          <ul className="slots">
            {sugg.electiveSlots.map((e, i) =>
              renderSlot(
                e,
                i,
                e.failedCode
                  ? `${e.failedCode} dersinden kaldın; aynısını ya da listeden başka bir dersi seçebilirsin.`
                  : undefined,
              ),
            )}
          </ul>
        </>
      )}
      {sugg.improvable.length > 0 && (
        <section>
          <h3>Not yükseltmek istersen (isteğe bağlı)</h3>
          <ul className="slots">
            {sugg.improvable.map((e, k) =>
              renderSlot(
                e,
                sugg.electiveSlots.length + k,
                `${e.passedCode} (${e.grade}) ile geçtin; notunu yükseltmek için aynısını ya da listeden başka bir dersi alabilirsin.`,
              ),
            )}
          </ul>
        </section>
      )}
      {!fromProgram && status.rows.length > 0 && (
        <details className="status-table">
          <summary>{`Ders durumu tablosu (${status.rows.length} satır)`}</summary>
          <div className="table-scroll">
            <table>
              <caption className="sr-only">Ders durumu tablosu</caption>
              <thead>
                <tr>
                  <th scope="col">Dönem</th>
                  <th scope="col">Ders</th>
                  <th scope="col">Not</th>
                  <th scope="col">Durum</th>
                </tr>
              </thead>
              <tbody>
                {statusTableRows(status.rows).map((r, i) => (
                  <tr key={i}>
                    <td>{r.term}</td>
                    <td>{r.course}</td>
                    <td>{r.grade || '—'}</td>
                    <td>{r.state}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small">Yalnız bu tarayıcıda gösterilir; hiçbir yere gönderilmez.</p>
        </details>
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
