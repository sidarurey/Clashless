import { useId } from 'react';
import type { Day } from '../data/schema.ts';
import type { Preferences } from '../solver/solve.ts';
import { DAY_NAMES, DAY_SHORT } from './format.ts';

interface Props {
  prefs: Preferences;
  onChange(p: Partial<Preferences>): void;
}

const WEEKDAYS: Day[] = [0, 1, 2, 3, 4];
/** Saatin okunuşuna göre ayrılma eki: 10:00'dan, 11:00'den, 13:00'ten. */
const ABLATIVE: Record<number, string> = { 10: 'dan', 11: 'den', 12: 'den', 13: 'ten', 14: 'ten' };

export function PreferencesPanel({ prefs, onChange }: Props) {
  const earlyId = useId();
  const conflictId = useId();
  const toggleDay = (d: Day) =>
    onChange({
      freeDays: prefs.freeDays.includes(d)
        ? prefs.freeDays.filter((x) => x !== d)
        : ([...prefs.freeDays, d].sort() as Day[]),
    });
  return (
    <fieldset className="prefs">
      <legend>Tercihler</legend>
      <div className="prefs-days" role="group" aria-label="Boş kalsın">
        <span className="prefs-label">Boş kalsın</span>
        {WEEKDAYS.map((d) => (
          <label key={d} className="day-toggle">
            <input type="checkbox" checked={prefs.freeDays.includes(d)} onChange={() => toggleDay(d)} />
            <span aria-hidden="true">{DAY_SHORT[d]}</span>
            <span className="sr-only">{DAY_NAMES[d]}</span>
          </label>
        ))}
      </div>
      <label htmlFor={earlyId}>En erken ders</label>
      <select
        id={earlyId}
        value={prefs.earliestHour ?? ''}
        onChange={(e) => onChange({ earliestHour: e.target.value ? Number(e.target.value) : null })}
      >
        <option value="">Fark etmez</option>
        {[10, 11, 12, 13, 14].map((h) => (
          <option key={h} value={h}>
            {`${h}:00'${ABLATIVE[h]} önce olmasın`}
          </option>
        ))}
      </select>
      <label className="check">
        <input
          type="checkbox"
          checked={prefs.minimizeGaps}
          onChange={(e) => onChange({ minimizeGaps: e.target.checked })}
        />
        Dersler arası boşlukları azalt
      </label>
      <label htmlFor={conflictId}>İzin verilen çakışma</label>
      <select
        id={conflictId}
        value={prefs.maxConflictHours}
        onChange={(e) => onChange({ maxConflictHours: Number(e.target.value) })}
      >
        {[0, 1, 2, 3, 4, 5, 6].map((h) => (
          <option key={h} value={h}>
            {h === 0 ? 'Hiç' : `En fazla ${h} saat`}
          </option>
        ))}
      </select>
    </fieldset>
  );
}
