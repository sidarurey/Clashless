import type { TermMeta } from '../data/useTerms.ts';

export function TermSelect({
  terms,
  value,
  onChange,
}: {
  terms: TermMeta[];
  value: string;
  onChange(id: string): void;
}) {
  return (
    <label className="term">
      <span className="sr-only">Dönem</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {terms.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  );
}
