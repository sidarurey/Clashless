import { useId, useMemo, useState } from 'react';
import type { Course } from '../data/schema.ts';
import { searchKey } from './format.ts';

interface Props {
  courses: Course[];
  inCart: Set<string>;
  onAdd(code: string): void;
  /** Ders kodu → kısa etiket (örn. "tekrar alınabilir", "ön koşul eksik"). */
  badges?: Map<string, string[]>;
  hidden?: Set<string>;
}

const MAX_RESULTS = 30;

export function CourseSearch({ courses, inCart, onAdd, badges, hidden }: Props) {
  const [q, setQ] = useState('');
  const id = useId();
  const index = useMemo(() => courses.map((c) => ({ c, key: searchKey(`${c.code} ${c.name}`) })), [courses]);
  const key = searchKey(q);
  const [easyFirst, setEasyFirst] = useState(false);
  const matched = key
    ? index.filter(({ c, key: k }) => k.includes(key) && !inCart.has(c.code) && !hidden?.has(c.code))
    : [];
  const results = (
    easyFirst
      ? [...matched].sort((a, b) => (a.c.difficulty?.overall ?? 99) - (b.c.difficulty?.overall ?? 99))
      : matched
  ).slice(0, MAX_RESULTS);

  return (
    <div className="search">
      <label htmlFor={id}>Ders ara</label>
      <input
        id={id}
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Kod ya da ad: cmpe351, veritabanı…"
        autoComplete="off"
      />
      <label className="check small">
        <input type="checkbox" checked={easyFirst} onChange={(e) => setEasyFirst(e.target.checked)} />
        Kolaydan zora sırala
      </label>
      <p className="sr-only" aria-live="polite">
        {key ? `${results.length} ders bulundu` : ''}
      </p>
      {key && results.length === 0 && <p className="muted">Bu dönemde eşleşen ders yok.</p>}
      {results.length > 0 && (
        <ul className="results">
          {results.map(({ c }) => (
            <li key={c.code}>
              <button
                type="button"
                onClick={() => {
                  onAdd(c.code);
                  setQ('');
                }}
              >
                <b>{c.code}</b> {c.name}
                {badges?.get(c.code)?.map((b) => (
                  <span key={b} className="badge">
                    {b}
                  </span>
                ))}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
