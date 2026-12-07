import { useState } from 'react';
import { FIRST_HOUR, LAST_HOUR, sectionKind, type Course, type Section } from '../data/schema.ts';
import type { CourseOption } from '../solver/options.ts';
import type { ConflictSlot } from '../solver/solve.ts';
import { colorIndex, DAY_NAMES, DAY_SHORT, hourLabel, sessionLabel } from './format.ts';

interface Props {
  options: CourseOption[];
  courses: Course[];
  conflictSlots?: ConflictSlot[];
  /** G-047: meşgul saatler, boş hücrede gri blok */
  blocked?: { day: number; from: number; to: number; label?: string }[];
  /** G-041: ayrıntıdan section'ı sabitle */
  onPin?(courseCode: string, sectionId: string): void;
  /** G-042: ayrıntıdan section'ı hariç tut */
  onExclude?(courseCode: string, sectionId: string): void;
}

interface Entry {
  courseCode: string;
  section: Section;
  room: string;
  instructors: string[];
}

const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i);

export function WeeklyGrid({ options, courses, conflictSlots = [], blocked = [], onPin, onExclude }: Props) {
  const [selected, setSelected] = useState<Entry | null>(null);
  const sectionById = new Map(courses.flatMap((c) => c.sections.map((s) => [s.id, s] as const)));
  const cells = new Map<string, Entry[]>();
  const online: Entry[] = [];
  for (const o of options)
    for (const id of o.sectionIds) {
      const section = sectionById.get(id);
      if (!section) continue;
      if (section.sessions.length === 0)
        online.push({ courseCode: o.courseCode, section, room: '', instructors: [] });
      for (const s of section.sessions)
        for (const h of s.hours) {
          const key = `${s.day}-${h}`;
          cells.set(key, [
            ...(cells.get(key) ?? []),
            { courseCode: o.courseCode, section, room: s.room, instructors: s.instructors },
          ]);
        }
    }
  const conflict = new Set(conflictSlots.map((c) => `${c.day}-${c.hour}`));
  const usesWeekend = [...cells.keys()].some((k) => k.startsWith('5-') || k.startsWith('6-'));
  const days = usesWeekend ? [0, 1, 2, 3, 4, 5, 6] : [0, 1, 2, 3, 4];
  const lastUsed = Math.max(17, ...[...cells.keys()].map((k) => Number(k.split('-')[1])));
  const hours = HOURS.filter((h) => h <= lastUsed);
  // Aynı section ardışık saatlerde (ve tek başına) varsa bloklar görsel olarak birleşir: ders tek parça okunur.
  // Çakışma işaretli saat birleşik kartın içinde kaybolmasın: o saatte birleştirme kesilir.
  const alone = (d: number, h: number, id: string) => {
    const list = cells.get(`${d}-${h}`);
    return list?.length === 1 && list[0]!.section.id === id && !conflict.has(`${d}-${h}`);
  };
  // Aynı section ardışık saatlerde tek başınaysa tek hücrede birleşir (rowSpan): ders tek kart okunur.
  const spanOf = (d: number, h: number): number => {
    const list = cells.get(`${d}-${h}`);
    if (list?.length !== 1 || !alone(d, h, list[0]!.section.id) || alone(d, h - 1, list[0]!.section.id))
      return 1;
    let n = 1;
    while (alone(d, h + n, list[0]!.section.id) && h + n <= lastUsed) n++;
    return n;
  };
  const covered = (d: number, h: number) => {
    const list = cells.get(`${d}-${h}`);
    return list?.length === 1 && alone(d, h, list[0]!.section.id) && alone(d, h - 1, list[0]!.section.id);
  };
  const detailOf = (h: number, span: number, e: Entry): BlockDetail => ({
    time: `${hourLabel(h)}–${hourLabel(h + span)}`,
    hours: `${span} saat`,
    name: courses.find((c) => c.code === e.courseCode)?.name ?? '',
    kind: KIND[sectionKind(e.section)] ?? '',
  });

  return (
    <div className="grid-wrap">
      {/* K-086: ekran okuyucu için gün gün düz metin özet */}
      <p className="sr-only" data-testid="grid-text">
        {days
          .map((d) => {
            const items: string[] = [];
            for (const o of options)
              for (const id of o.sectionIds) {
                const sec = sectionById.get(id);
                for (const x of sec?.sessions ?? [])
                  if (x.day === d)
                    items.push(
                      `${id} ${hourLabel(Math.min(...x.hours))}–${hourLabel(Math.max(...x.hours) + 1)}`,
                    );
              }
            return items.length ? `${DAY_NAMES[d]}: ${items.join(', ')}.` : '';
          })
          .filter(Boolean)
          .join(' ')}
      </p>
      <table className="week">
        <caption className="sr-only">Haftalık ders programı</caption>
        <thead>
          <tr>
            <th scope="col" className="week-corner">
              <span className="sr-only">Saat</span>
            </th>
            {days.map((d) => (
              <th key={d} scope="col" aria-label={DAY_NAMES[d]}>
                <span className="day-long">{DAY_NAMES[d]}</span>
                <span className="day-short" aria-hidden="true">
                  {DAY_SHORT[d]}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hours.map((h) => (
            <tr key={h}>
              <th scope="row" className="week-hour">
                {hourLabel(h)}
              </th>
              {days.map((d) => {
                const key = `${d}-${h}`;
                const entries = cells.get(key) ?? [];
                const isConflict = conflict.has(key);
                if (covered(d, h)) return null;
                const span = spanOf(d, h);
                return (
                  <td
                    key={d}
                    data-testid={`cell-${key}`}
                    data-conflict={String(isConflict)}
                    className={`week-cell${span > 1 ? ' week-span' : ''}`}
                    rowSpan={span > 1 ? span : undefined}
                  >
                    {isConflict && (
                      <>
                        {/* K-087: renk görmeden de çakışma: desen + ikon */}
                        <span className="week-conflict-icon" aria-hidden="true" data-testid="conflict-icon">
                          ⚠
                        </span>
                        <span className="sr-only">çakışma</span>
                      </>
                    )}
                    {entries.length === 0 &&
                      blocked
                        .filter((b) => b.day === d && b.from <= h && h <= b.to)
                        .slice(0, 1)
                        .map((b) => (
                          <span key="busy" className="week-busy" data-testid="busy-block">
                            {b.label || 'Meşgul'}
                          </span>
                        ))}
                    {entries.map((e) => (
                      <Block
                        key={e.section.id}
                        entry={e}
                        onSelect={setSelected}
                        detail={span > 1 ? detailOf(h, span, e) : undefined}
                      />
                    ))}
                  </td>
                );
              })}
            </tr>
          ))}
          {online.length > 0 && (
            <tr data-testid="online-row">
              <th scope="row" className="week-hour">
                Online
              </th>
              <td colSpan={days.length} className="week-cell">
                <div className="online-list">
                  {online.map((e) => (
                    <Block key={e.section.id} entry={e} onSelect={setSelected} />
                  ))}
                </div>
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {selected && (
        <Detail
          entry={selected}
          course={courses.find((c) => c.code === selected.courseCode)}
          onClose={() => setSelected(null)}
          onPin={
            onPin &&
            (() => {
              onPin(selected.courseCode, selected.section.id);
              setSelected(null);
            })
          }
          onExclude={
            onExclude &&
            (() => {
              onExclude(selected.courseCode, selected.section.id);
              setSelected(null);
            })
          }
        />
      )}
    </div>
  );
}

const KIND: Record<string, string> = { teori: 'teori', lab: 'lab', ps: 'PS', uygulama: 'lab/PS' };

/** Bloğa dokununca: dar ekranda kesilen bilgilerin tamamı. */
function Detail({
  entry,
  course,
  onClose,
  onPin,
  onExclude,
}: {
  entry: Entry;
  course?: Course;
  onClose(): void;
  onPin?: () => void;
  onExclude?: () => void;
}) {
  const s = entry.section;
  return (
    <section className="block-detail" role="region" aria-label="Section ayrıntısı">
      <div className="block-detail-head">
        <b>{s.id}</b>
        <button type="button" className="icon" aria-label="Kapat" onClick={onClose}>
          ×
        </button>
      </div>
      <p>
        {course?.name ?? entry.courseCode} · {KIND[sectionKind(s)]}
      </p>
      {s.sessions.length === 0 ? (
        <p>Online / saatsiz</p>
      ) : (
        s.sessions.map((x, i) => (
          <p key={i} className="muted small">
            {sessionLabel(x)}
            {x.room && ` · ${x.room}`}
            {x.instructors.length > 0 && ` · ${x.instructors.join(', ')}`}
          </p>
        ))
      )}
      {(onPin || onExclude) && (
        <div className="chips">
          {onPin && (
            <button type="button" className="chip" onClick={onPin}>
              Bu section'ı sabitle
            </button>
          )}
          {onExclude && (
            <button type="button" className="chip" onClick={onExclude}>
              Bu section'ı hariç tut
            </button>
          )}
        </div>
      )}
    </section>
  );
}

interface BlockDetail {
  time: string;
  hours: string;
  name: string;
  kind: string;
}

function Block({
  entry,
  onSelect,
  detail,
}: {
  entry: Entry;
  onSelect(e: Entry): void;
  detail?: BlockDetail;
}) {
  return (
    <button
      type="button"
      className={`block c${colorIndex(entry.courseCode)}${detail ? ' block-long' : ''}`}
      onClick={() => onSelect(entry)}
    >
      <b>
        <span className="sr-only">{entry.section.id}</span>
        {/* Görünen kod dar sütunda yalnız ders kodundan sonra ve "/" önünden kırılır */}
        <span aria-hidden="true">
          {entry.courseCode}
          <wbr />
          {entry.section.id
            .slice(entry.courseCode.length)
            .split('/')
            .map((part, k) => (
              <span key={k}>
                {k > 0 && <wbr />}
                {k > 0 ? `/${part}` : part}
              </span>
            ))}
        </span>
      </b>
      {entry.room && <span className="block-room">{entry.room}</span>}
      {entry.instructors.length > 0 && <span className="block-who">{entry.instructors.join(', ')}</span>}
      {detail && (detail.name || detail.kind) && (
        <span className="block-name">{[detail.name, detail.kind].filter(Boolean).join(' · ')}</span>
      )}
      {detail && (
        <span className="block-foot">
          <span>{detail.time}</span>
          <span>{detail.hours}</span>
        </span>
      )}
      <span className="sr-only"> ayrıntı</span>
    </button>
  );
}
