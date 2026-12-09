import { useId, useState } from 'react';
import type { Day } from '../data/schema.ts';
import {
  DEFAULT_PREFS,
  isNormalWeights,
  type DayHours,
  type Preferences,
  type Weight,
} from '../solver/solve.ts';
import { DAY_NAMES, DAY_SHORT, sessionLabel } from './format.ts';
import { isCovered, normalizeBlocked } from '../prefs/blocked.ts';
import { readBusyTemplate, saveBusyTemplate } from '../prefs/busyTemplate.ts';
import { busyFromIcs } from '../prefs/icsBusy.ts';
import { readText } from './files.ts';
import { ABLATIVE, changedPrefCount, prefsSummary } from './prefsSummary.ts';

interface Props {
  prefs: Preferences;
  onChange(p: Partial<Preferences>): void;
  /** Panel açık başlasın mı (telefonda kapalı başlar, özet görünür) */
  defaultOpen?: boolean;
  /** Dönemde dersi olan hafta sonu günleri: "Boş kalsın"da hafta içinin ardından gösterilir */
  weekendDays?: Day[];
  /** Varsayılana dön (geri alınabilir) */
  onReset?(): void;
}

const WEEKDAYS: Day[] = [0, 1, 2, 3, 4];

/** Tercihler varsayılanla aynı mı (isteğe bağlı alanlar kapalıysa varsayılan sayılır)? */
const isDefaultPrefs = (p: Preferences) =>
  !p.anyFreeDay &&
  !p.maxDailyHours &&
  !p.maxConsecutive &&
  !p.campusBuffer &&
  isNormalWeights(p.weights) &&
  !Object.values(p.soft ?? {}).some(Boolean) &&
  !(p.dayHours ?? []).some((d) => d.from !== null || d.to !== null) &&
  (Object.keys(DEFAULT_PREFS) as (keyof typeof DEFAULT_PREFS)[]).every(
    (k) => JSON.stringify(p[k]) === JSON.stringify(DEFAULT_PREFS[k]),
  );

export function PreferencesPanel({ prefs, onChange, defaultOpen = true, weekendDays = [], onReset }: Props) {
  const [dayHoursOpen, setDayHoursOpen] = useState(false);
  const [open, setOpen] = useState(defaultOpen);
  const earlyId = useId();
  const lateId = useId();
  const conflictId = useId();
  const dailyId = useId();
  const consecId = useId();
  const toggleDay = (d: Day) =>
    onChange({
      freeDays: prefs.freeDays.includes(d)
        ? prefs.freeDays.filter((x) => x !== d)
        : ([...prefs.freeDays, d].sort() as Day[]),
    });
  return (
    <details
      className="prefs-box"
      id="tercihler"
      open={open}
      onToggle={(e) => setOpen((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary>
        <span className="prefs-title">Tercihler</span>
        {changedPrefCount(prefs) > 0 && (
          <span className="badge" aria-label={`${changedPrefCount(prefs)} tercih değişti`}>
            {changedPrefCount(prefs)}
          </span>
        )}
        {!open && <span className="prefs-summary">{prefsSummary(prefs)}</span>}
      </summary>
      <fieldset className="prefs">
        <legend className="sr-only">Tercihler</legend>
        <div className="prefs-quick chips" role="group" aria-label="Hızlı tercihler">
          {(
            [
              [
                'Sabah dersi yok',
                prefs.earliestHour !== null && prefs.earliestHour >= 10,
                () =>
                  onChange({
                    earliestHour: prefs.earliestHour !== null && prefs.earliestHour >= 10 ? null : 10,
                  }),
              ],
              ['Cuma boş', prefs.freeDays.includes(4), () => toggleDay(4)],
              ['Öğle arası', prefs.lunchBreak, () => onChange({ lunchBreak: !prefs.lunchBreak })],
              ['Az gün', prefs.fewerDays, () => onChange({ fewerDays: !prefs.fewerDays })],
            ] as const
          ).map(([label, on, act]) => (
            <button
              key={label}
              type="button"
              className={`chip ${on ? 'chip-on' : ''}`}
              aria-pressed={on}
              onClick={act}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="prefs-days" role="group" aria-label="Boş kalsın">
          <span className="prefs-label">Boş kalsın</span>
          {[...WEEKDAYS, ...weekendDays].map((d) => (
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
        <label htmlFor={lateId}>En geç ders</label>
        <select
          id={lateId}
          value={prefs.latestHour ?? ''}
          onChange={(e) => onChange({ latestHour: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">Fark etmez</option>
          {[15, 16, 17, 18, 19].map((h) => (
            <option key={h} value={h}>
              {`${h}:00'${ABLATIVE[h]} sonra olmasın`}
            </option>
          ))}
        </select>
        {/* K-011: kişisel önem kademeleri */}
        <fieldset className="weights">
          <legend className="small">Ne kadar önemli?</legend>
          {(
            [
              ['gaps', 'Boşluk saatleri'],
              ['days', 'Kampüs günü sayısı'],
              ['early', 'Sabah 9 dersi'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="weight-row small">
              <span>{label}</span>
              <select
                value={prefs.weights?.[k] ?? 1}
                onChange={(e) =>
                  onChange({ weights: { ...prefs.weights, [k]: Number(e.target.value) as Weight } })
                }
              >
                <option value={0}>Az</option>
                <option value={1}>Normal</option>
                <option value={2}>Çok</option>
              </select>
            </label>
          ))}
        </fieldset>
        {/* K-046: kesin ya da mümkünse */}
        <fieldset className="weights">
          <legend className="small">Kesin mi, mümkünse mi?</legend>
          {(
            [
              ['freeDays', 'Boş günler'],
              ['hours', 'Saat sınırları'],
              ['lunch', 'Öğle arası'],
              ['blocked', 'Meşgul saatler'],
            ] as const
          ).map(([k, label]) => (
            <label key={k} className="weight-row small">
              <span>{label}</span>
              <select
                value={prefs.soft?.[k] ? 'soft' : 'hard'}
                onChange={(e) => onChange({ soft: { ...prefs.soft, [k]: e.target.value === 'soft' } })}
              >
                <option value="hard">Kesin</option>
                <option value="soft">Mümkünse</option>
              </select>
            </label>
          ))}
        </fieldset>
        {/* K-018: gün bazında saat aralığı */}
        <button
          type="button"
          className="link small"
          aria-expanded={dayHoursOpen}
          onClick={() => setDayHoursOpen(!dayHoursOpen)}
        >
          Her güne ayrı saat
        </button>
        {dayHoursOpen &&
          WEEKDAYS.map((d) => {
            const cur = (prefs.dayHours ?? []).find((x) => x.day === d) ?? { day: d, from: null, to: null };
            const set = (patch: Partial<DayHours>) => {
              const next = { ...cur, ...patch };
              const rest = (prefs.dayHours ?? []).filter((x) => x.day !== d);
              onChange({ dayHours: next.from === null && next.to === null ? rest : [...rest, next] });
            };
            return (
              <div key={d} className="day-hours-row">
                <span>{DAY_NAMES[d]}</span>
                <select
                  aria-label={`${DAY_NAMES[d]} en erken`}
                  value={cur.from ?? ''}
                  onChange={(e) => set({ from: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">—</option>
                  {[10, 11, 12, 13, 14, 15].map((h) => (
                    <option key={h} value={h}>{`${h}:00'${ABLATIVE[h]} önce yok`}</option>
                  ))}
                </select>
                <select
                  aria-label={`${DAY_NAMES[d]} en geç`}
                  value={cur.to ?? ''}
                  onChange={(e) => set({ to: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">—</option>
                  {[12, 13, 14, 15, 16, 17, 18, 19].map((h) => (
                    <option key={h} value={h}>{`${h}:00'${ABLATIVE[h]} sonra yok`}</option>
                  ))}
                </select>
              </div>
            );
          })}
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.minimizeGaps}
            onChange={(e) => onChange({ minimizeGaps: e.target.checked })}
          />
          Dersler arası boşlukları azalt
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.lunchBreak}
            onChange={(e) => onChange({ lunchBreak: e.target.checked })}
          />
          Öğle arası (12:00–14:00 arasında en az bir saat boş)
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.fewerDays}
            onChange={(e) => onChange({ fewerDays: e.target.checked })}
          />
          Kampüse daha az gün geleyim
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={prefs.anyFreeDay}
            onChange={(e) => onChange({ anyFreeDay: e.target.checked })}
          />
          Haftada en az bir boş gün olsun (hangisi olursa)
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={Boolean(prefs.campusBuffer)}
            onChange={(e) => onChange({ campusBuffer: e.target.checked })}
          />
          Kampüs değiştirirken arada mola olsun
        </label>
        <BlockedTimes prefs={prefs} onChange={onChange} />
        <label htmlFor={dailyId}>Günde en fazla ders</label>
        <select
          id={dailyId}
          value={prefs.maxDailyHours ?? ''}
          onChange={(e) => onChange({ maxDailyHours: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">Sınır yok</option>
          {[3, 4, 5, 6, 7, 8].map((h) => (
            <option key={h} value={h}>
              {`${h} saat`}
            </option>
          ))}
        </select>
        <label htmlFor={consecId}>Arka arkaya en fazla ders</label>
        <select
          id={consecId}
          value={prefs.maxConsecutive ?? ''}
          onChange={(e) => onChange({ maxConsecutive: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">Sınır yok</option>
          {[2, 3, 4, 5].map((h) => (
            <option key={h} value={h}>
              {`${h} saat`}
            </option>
          ))}
        </select>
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
        {onReset && !isDefaultPrefs(prefs) && (
          <p>
            <button type="button" className="link" onClick={onReset}>
              Tercihleri sıfırla
            </button>
          </p>
        )}
      </fieldset>
    </details>
  );
}

const HOURS = Array.from({ length: 14 }, (_, i) => 9 + i);

function BlockedTimes({ prefs, onChange }: Props) {
  const [day, setDay] = useState<Day>(0);
  const [from, setFrom] = useState(13);
  const [to, setTo] = useState(14);
  const [name, setName] = useState('');
  const ids = { d: useId(), f: useId(), t: useId(), i: useId(), n: useId() };
  const [imported, setImported] = useState('');
  const [templateNote, setTemplateNote] = useState('');
  // Eski kayıtlardaki tekrarlar da tek görünsün; ekleme ve silme bu temiz liste üzerinden.
  const blocked = normalizeBlocked(prefs.blocked);
  const duplicate = isCovered(blocked, { day, from, to });
  const label = (b: { day: Day; from: number; to: number }) =>
    sessionLabel({
      day: b.day,
      hours: Array.from({ length: b.to - b.from + 1 }, (_, i) => b.from + i),
      room: '',
      instructors: [],
    });
  return (
    <div className="blocked">
      <span className="prefs-label">Meşgul saatlerim (iş, kulüp…)</span>
      {blocked.length > 0 && (
        <ul className="blocked-list">
          {blocked.map((b, i) => (
            <li key={`${b.day}-${b.from}-${b.to}-${i}`}>
              <span>{b.label ? `${b.label} · ${label(b)}` : label(b)}</span>
              <button
                type="button"
                className="icon"
                aria-label={`${label(b)} meşgul saatini kaldır`}
                onClick={() => onChange({ blocked: blocked.filter((_, j) => j !== i) })}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="blocked-add">
        <label htmlFor={ids.d} className="sr-only">
          Meşgul gün
        </label>
        <select id={ids.d} value={day} onChange={(e) => setDay(Number(e.target.value) as Day)}>
          {DAY_NAMES.slice(0, 6).map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
        <label htmlFor={ids.f} className="sr-only">
          Meşgul başlangıç
        </label>
        <select
          id={ids.f}
          value={from}
          onChange={(e) => {
            const v = Number(e.target.value);
            setFrom(v);
            if (to < v) setTo(v);
          }}
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {h}:00
            </option>
          ))}
        </select>
        <span aria-hidden="true">–</span>
        <label htmlFor={ids.t} className="sr-only">
          Meşgul bitiş
        </label>
        <select id={ids.t} value={to} onChange={(e) => setTo(Number(e.target.value))}>
          {HOURS.filter((h) => h >= from).map((h) => (
            <option key={h} value={h}>
              {h + 1}:00
            </option>
          ))}
        </select>
        <label htmlFor={ids.n} className="sr-only">
          Meşgul saat adı
        </label>
        <input
          id={ids.n}
          className="blocked-name"
          value={name}
          maxLength={20}
          placeholder="Ad (ör. İş)"
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="button"
          className="chip"
          aria-label="Meşgul saat ekle"
          disabled={duplicate}
          onClick={() => {
            const n = name.trim();
            onChange({
              blocked: normalizeBlocked([...blocked, { day, from, to, ...(n ? { label: n } : {}) }]),
            });
            setName('');
          }}
        >
          + Ekle
        </button>
        {duplicate && <span className="muted small">Bu saat zaten ekli.</span>}
      </div>
      {/* K-042: şablon */}
      <div className="chips">
        {blocked.length > 0 && (
          <button
            type="button"
            className="link small"
            onClick={() => {
              saveBusyTemplate(blocked);
              setTemplateNote('Şablon bu cihaza kaydedildi.');
            }}
          >
            Şablon olarak kaydet
          </button>
        )}
        {readBusyTemplate().length > 0 && (
          <button
            type="button"
            className="link small"
            onClick={() => {
              const t = readBusyTemplate().filter((b) => !isCovered(blocked, b));
              if (t.length) onChange({ blocked: normalizeBlocked([...blocked, ...t]) });
              setTemplateNote(
                t.length ? `${t.length} meşgul saat şablondan eklendi.` : 'Şablondaki saatler zaten ekli.',
              );
            }}
          >
            Şablonu uygula
          </button>
        )}
        {templateNote && (
          <span className="muted small" role="status">
            {templateNote}
          </span>
        )}
      </div>
      <div className="blocked-import">
        <label htmlFor={ids.i} className="link">
          Takvimden içe aktar (.ics)
        </label>
        <input
          id={ids.i}
          type="file"
          accept=".ics,text/calendar"
          className="sr-only"
          onChange={async (e) => {
            const input = e.currentTarget;
            const file = input.files?.[0];
            input.value = '';
            if (!file) return;
            const { blocks, skipped } = busyFromIcs(await readText(file).catch(() => ''));
            const fresh = blocks.filter((b) => !isCovered(blocked, b));
            if (fresh.length) onChange({ blocked: normalizeBlocked([...blocked, ...fresh]) });
            setImported(
              fresh.length || skipped
                ? `${fresh.length} haftalık meşgul saat eklendi${skipped ? `; ${skipped} tekrarlanmayan etkinlik atlandı` : ''}.`
                : 'Dosyada haftalık tekrarlanan etkinlik bulunamadı.',
            );
          }}
        />
        <span className="muted small">Dosya bu cihazda okunur, hiçbir yere gönderilmez.</span>
        {imported && (
          <p className="small" role="status">
            {imported}
          </p>
        )}
      </div>
    </div>
  );
}
