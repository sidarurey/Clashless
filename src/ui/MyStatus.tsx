import { useId, useMemo, useState } from 'react';
import type { Term } from '../data/schema.ts';
import { parseCurriculum } from '../student/parseCurriculum.ts';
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
}

export function MyStatus({ term, text, remember, inCart, onLoad, onClear, onAdd, warnFor }: Props) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [keep, setKeep] = useState(remember);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const status = useMemo(() => (text ? buildStatus(parseCurriculum(text)) : null), [text]);
  /** Seçmeli seçenekleri kolaydan zora; puanı olmayanlar sonda (en iyi programa en kolay ulaşma). */
  const byEase = (codes: string[]) =>
    [...codes].sort((a, b) => (diffOf.get(a) ?? 99) - (diffOf.get(b) ?? 99) || a.localeCompare(b, 'tr'));
  const diffOf = useMemo(
    () => new Map(term.courses.filter((c) => c.difficulty).map((c) => [c.code, c.difficulty!.overall])),
    [term],
  );
  const sugg = useMemo(() => (status ? buildSuggestions(status, term) : null), [status, term]);

  const load = () => {
    const rows = parseCurriculum(draft);
    if (rows.length === 0) {
      setError(
        "Müfredat satırı bulunamadı. SIS'te Mevcut Müfredat sekmesini açıp tümünü seç (Ctrl+A) ve kopyala.",
      );
      return;
    }
    setError(null);
    onLoad(draft, keep);
    const s = buildSuggestions(buildStatus(rows), term);
    s.autoRequired.forEach((code) => onAdd(code, true));
    setDraft('');
  };

  const AddButton = ({ code, required }: { code: string; required: boolean }) =>
    inCart.has(code) ? (
      <span className="muted">{code} sepette</span>
    ) : (
      <button
        type="button"
        className="chip"
        aria-label={`${code} ekle${warnFor?.(code) ? ` (${warnFor(code)})` : ''}`}
        title={warnFor?.(code) ?? undefined}
        onClick={() => onAdd(code, required)}
      >
        {warnFor?.(code) && <span aria-hidden="true">⚠ </span>}+ {code}
        {diffOf.get(code) !== undefined && <span className="chip-diff"> · {diffOf.get(code)}</span>}
      </button>
    );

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
        <button type="button" className="secondary" onClick={load} disabled={!draft.trim()}>
          Ders durumumu yükle
        </button>
      </details>
    );
  }

  const states = [...status.states.values()];
  const locked = states.filter((s) => s === 'passed-locked').length;
  const failed = states.filter((s) => s === 'failed').length;
  return (
    <section className="mystatus is-loaded" aria-label="Ders durumum">
      <h2>Ders durumum</h2>
      <p className="small">
        {locked} ders geçilmiş (aramada gizlendi) · {failed} ders alttan
        {sugg.autoRequired.length > 0 &&
          ` · ${sugg.autoRequired.length} tanesi bu dönem açık, sepete eklendi`}
      </p>
      {sugg.curriculum.length > 0 && (
        <>
          <h3>Müfredata göre alınmamış</h3>
          <div className="chips">
            {sugg.curriculum.map((code) => (
              <AddButton key={code} code={code} required />
            ))}
          </div>
          {sugg.curriculum.filter((c) => !inCart.has(c)).length > 1 && (
            <button
              type="button"
              className="link"
              onClick={() => sugg.curriculum.filter((c) => !inCart.has(c)).forEach((c) => onAdd(c, true))}
            >
              {`Hepsini ekle (${sugg.curriculum.filter((c) => !inCart.has(c)).length} ders)`}
            </button>
          )}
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
                          {i === 0 && diffOf.has(code) && <span className="badge">en kolay</span>}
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
    </section>
  );
}
