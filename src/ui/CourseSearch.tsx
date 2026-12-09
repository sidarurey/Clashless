import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { Course } from '../data/schema.ts';
import { scrollBehavior, searchKey } from './format.ts';
import { courseTimeSummary } from './timeSummary.ts';

interface Props {
  courses: Course[];
  inCart: Set<string>;
  onAdd(code: string): void;
  /** Ders kodu → kısa etiket (örn. "tekrar alınabilir", "ön koşul eksik"). */
  badges?: Map<string, string[]>;
  hidden?: Set<string>;
  /** Ders gösterilen programa sığar mı? (program yoksa verilmez) */
  fits?(code: string): boolean;
  /** G-057: ders durumu yüklüyken boş seçmeli kalemlerine uyan dersler */
  slotCodes?: Set<string>;
}

const MAX_RESULTS = 30;

/** G-171: bu sayıdan çok derste arama 100 ms gecikmeli */
const DEBOUNCE_OVER = 500;

export function CourseSearch({ courses, inCart, onAdd, badges, hidden, fits, slotCodes }: Props) {
  const [q, setQ] = useState('');
  const focusTimer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(focusTimer.current), []);
  const listRef = useRef<HTMLUListElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const id = useId();
  // Kod, ad ve hoca adlarıyla aranır.
  const index = useMemo(
    () =>
      courses.map((c) => {
        const hocalar = new Set(c.sections.flatMap((s) => s.sessions.flatMap((x) => x.instructors)));
        return {
          c,
          key: searchKey(`${c.code} ${c.name}`),
          people: searchKey([...hocalar].join('|')),
          // G-077: haftalık konular ("SQL" → CMPE 351)
          topics: (c.detail?.weeklyTopics ?? []).map((t) => ({ raw: t.topic, key: searchKey(t.topic) })),
          times: courseTimeSummary(c),
        };
      }),
    [courses],
  );
  // G-171: büyük veride yazarken her tuşta süzme yapılmasın (100 ms); küçük veride anında.
  const big = courses.length > DEBOUNCE_OVER;
  const [slowQ, setSlowQ] = useState(q);
  useEffect(() => {
    if (!big) return;
    const t = setTimeout(() => setSlowQ(q), 100);
    return () => clearTimeout(t);
  }, [q, big]);
  const key = searchKey(big ? slowQ : q);
  const [easyFirst, setEasyFirst] = useState(false);
  const [onlyFits, setOnlyFits] = useState(false);
  const [onlySlots, setOnlySlots] = useState(false);
  const [onlyEasy, setOnlyEasy] = useState(false);
  const [prefix, setPrefix] = useState('');
  const prefixes = useMemo(
    () => [...new Set(courses.map((c) => c.code.split(' ')[0]!))].sort((a, b) => a.localeCompare(b, 'tr')),
    [courses],
  );
  // Bölüm kodu seçiliyse yazmadan da o bölümün dersleri listelenir.
  const matched =
    key || prefix
      ? index.filter(
          ({ c, key: k, people, topics }) =>
            (!prefix || c.code.split(' ')[0] === prefix) &&
            (!key ||
              k.includes(key) ||
              (key.length >= 3 && people.includes(key)) ||
              (key.length >= 3 && topics.some((t) => t.key.includes(key)))) &&
            !inCart.has(c.code) &&
            !hidden?.has(c.code) &&
            (!onlyFits || !fits || fits(c.code)) &&
            (!onlySlots || !slotCodes || slotCodes.has(c.code)) &&
            // G-079: zorluk ≤ 5 (bilgisi olmayan ders elenir)
            (!onlyEasy || (c.difficulty?.overall ?? 99) <= 5),
        )
      : [];
  const results = (
    easyFirst
      ? [...matched].sort((a, b) => (a.c.difficulty?.overall ?? 99) - (b.c.difficulty?.overall ?? 99))
      : matched
  ).slice(0, MAX_RESULTS);

  const add = (code: string) => {
    onAdd(code);
    setQ('');
  };

  return (
    <div className="search">
      <label htmlFor={id}>Ders ara</label>
      <input
        id={id}
        ref={inputRef}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={(e) => {
          // Telefonda klavye açılınca arama kutusu üstte kalsın, sonuçlar klavyenin altında kaybolmasın.
          const el = e.currentTarget;
          if (typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 959px)').matches)
            focusTimer.current = setTimeout(
              () => el.scrollIntoView?.({ block: 'start', behavior: scrollBehavior() }),
              300,
            );
        }}
        // Kutudan çıkınca (ör. alt çubuğa dokununca) bekleyen kaydırma iptal: başka yere gidişi bozmasın.
        onBlur={() => clearTimeout(focusTimer.current)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && results[0]) {
            e.preventDefault();
            add(results[0].c.code);
          }
          // G-060: aşağı ok ilk sonuca geçer
          if (e.key === 'ArrowDown' && results[0]) {
            e.preventDefault();
            listRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
          }
        }}
        placeholder="Kod, ad ya da hoca: cmpe351, veritabanı…"
        autoComplete="off"
      />
      {prefixes.length > 1 && (
        <label className="prefix small">
          <span>Bölüm kodu</span>
          <select value={prefix} onChange={(e) => setPrefix(e.target.value)}>
            <option value="">Tümü</option>
            {prefixes.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="check small">
        <input type="checkbox" checked={easyFirst} onChange={(e) => setEasyFirst(e.target.checked)} />
        Kolaydan zora sırala
      </label>
      {slotCodes && slotCodes.size > 0 && (
        <label className="check small">
          <input type="checkbox" checked={onlySlots} onChange={(e) => setOnlySlots(e.target.checked)} />
          Yalnızca seçmeli boşluğuma uyanlar
        </label>
      )}
      <label className="check small">
        <input type="checkbox" checked={onlyEasy} onChange={(e) => setOnlyEasy(e.target.checked)} />
        Yalnızca zorluk ≤ 5
      </label>
      {fits && (
        <label className="check small">
          <input type="checkbox" checked={onlyFits} onChange={(e) => setOnlyFits(e.target.checked)} />
          Yalnızca programıma sığanlar
        </label>
      )}
      <p className="sr-only" aria-live="polite">
        {key || prefix ? `${results.length} ders bulundu` : ''}
      </p>
      {(key || prefix) && results.length === 0 && <p className="muted">Bu dönemde eşleşen ders yok.</p>}
      {results.length > 0 && (
        <ul
          className="results"
          ref={listRef}
          onKeyDown={(e) => {
            // G-060: ok tuşlarıyla sonuçlar arasında gezin; Esc ve en üstte yukarı ok aramaya döner.
            const items = [...(listRef.current?.querySelectorAll<HTMLButtonElement>('li > button') ?? [])];
            const at = items.indexOf(document.activeElement as HTMLButtonElement);
            if (at === -1) return;
            if (e.key === 'ArrowDown' && at < items.length - 1) {
              e.preventDefault();
              items[at + 1]!.focus();
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              if (at > 0) items[at - 1]!.focus();
              else inputRef.current?.focus();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              inputRef.current?.focus();
            }
          }}
        >
          {results.map(({ c, times, key: k, topics }) => (
            <li key={c.code}>
              <button type="button" onClick={() => add(c.code)}>
                <b>{c.code}</b> {c.name}
                {times && <span className="muted">{` · ${times}`}</span>}
                {key.length >= 3 &&
                  !k.includes(key) &&
                  (() => {
                    const hit = topics.find((t) => t.key.includes(key));
                    return hit ? <span className="muted small">{` · konu: ${hit.raw}`}</span> : null;
                  })()}
                {badges?.get(c.code)?.map((b) => (
                  <span key={b} className="badge">
                    {b}
                  </span>
                ))}
                {fits &&
                  (fits(c.code) ? (
                    <span className="badge badge-fit">sığar</span>
                  ) : (
                    <span className="badge badge-clash">çakışır</span>
                  ))}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
