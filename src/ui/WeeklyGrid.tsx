import { useState } from 'react';
import { FIRST_HOUR, LAST_HOUR, sectionKind, type Course, type Section } from '../data/schema.ts';
import type { CourseOption } from '../solver/options.ts';
import type { ConflictSlot } from '../solver/solve.ts';
import { colorIndex, DAY_NAMES, DAY_SHORT, hourLabel, sessionLabel } from './format.ts';

interface Props {
  options: CourseOption[];
  courses: Course[];
  conflictSlots?: ConflictSlot[];
}

interface Entry {
  courseCode: string;
  section: Section;
  room: string;
  instructors: string[];
}

const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR + 1 }, (_, i) => FIRST_HOUR + i);

export function WeeklyGrid({ options, courses, conflictSlots = [] }: Props) {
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
  const alone = (d: number, h: number, id: string) => {
    const list = cells.get(`${d}-${h}`);
    return list?.length === 1 && list[0]!.section.id === id;
  };
  // Birden çok saat süren dersin ilk bloğu: boş kalan yeri saat aralığı, ders adı ve türle doldur.
  const detailOf = (d: number, h: number, e: Entry): BlockDetail | undefined => {
    if (alone(d, h - 1, e.section.id) || !alone(d, h + 1, e.section.id)) return undefined;
    let end = h + 1;
    while (alone(d, end + 1, e.section.id)) end++;
    return {
      time: `${hourLabel(h)}–${String(end).padStart(2, '0')}:50`,
      name: courses.find((c) => c.code === e.courseCode)?.name ?? '',
      kind: KIND[sectionKind(e.section)] ?? '',
    };
  };
  const joinOf = (d: number, h: number, id: string) =>
    `${alone(d, h - 1, id) ? ' join-top' : ''}${alone(d, h + 1, id) ? ' join-bottom' : ''}`;

  return (
    <div className="grid-wrap">
      <table className="week">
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
                return (
                  <td
                    key={d}
                    data-testid={`cell-${key}`}
                    data-conflict={String(isConflict)}
                    className="week-cell"
                  >
                    {isConflict && <span className="sr-only">çakışma</span>}
                    {entries.map((e) => (
                      <Block
                        key={e.section.id}
                        entry={e}
                        onSelect={setSelected}
                        join={entries.length === 1 ? joinOf(d, h, e.section.id) : ''}
                        detail={entries.length === 1 ? detailOf(d, h, e) : undefined}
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
        />
      )}
    </div>
  );
}

const KIND: Record<string, string> = { teori: 'teori', lab: 'lab', ps: 'PS', uygulama: 'lab/PS' };

/** Bloğa dokununca: dar ekranda kesilen bilgilerin tamamı. */
function Detail({ entry, course, onClose }: { entry: Entry; course?: Course; onClose(): void }) {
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
    </section>
  );
}

interface BlockDetail {
  time: string;
  name: string;
  kind: string;
}

function Block({
  entry,
  onSelect,
  join = '',
  detail,
}: {
  entry: Entry;
  onSelect(e: Entry): void;
  join?: string;
  detail?: BlockDetail;
}) {
  // Devam saati: üstteki blokla aynı ders; ekran okuyucu ve klavye için ilk saatin bloğu yeter.
  const continued = join.includes('join-top');
  return (
    <button
      type="button"
      className={`block c${colorIndex(entry.courseCode)}${join}`}
      onClick={() => onSelect(entry)}
      aria-hidden={continued || undefined}
      tabIndex={continued ? -1 : undefined}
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
      {detail && <span className="block-time">{detail.time}</span>}
      {entry.room && <span className="block-room">{entry.room}</span>}
      {entry.instructors.length > 0 && <span className="block-who">{entry.instructors.join(', ')}</span>}
      {detail && (detail.name || detail.kind) && (
        <span className="block-name">{[detail.name, detail.kind].filter(Boolean).join(' · ')}</span>
      )}
      <span className="sr-only"> ayrıntı</span>
    </button>
  );
}
