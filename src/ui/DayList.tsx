import { sectionKind, type Course, type Section } from '../data/schema.ts';
import type { CourseOption } from '../solver/options.ts';
import type { ConflictSlot } from '../solver/solve.ts';
import { hoursPerDay } from '../solver/stats.ts';
import { colorIndex, DAY_NAMES, hourLabel } from './format.ts';

const KIND: Record<string, string> = { teori: 'teori', lab: 'lab', ps: 'PS', uygulama: 'lab/PS' };

interface Item {
  courseCode: string;
  name: string;
  section: Section;
  from: number;
  to: number;
  room: string;
  instructors: string[];
  conflict: boolean;
}

/** Telefon için gün gün liste: tablo dar ekranda kesildiğinde her ders tam okunur. */
export function DayList({
  options,
  courses,
  conflictSlots = [],
}: {
  options: CourseOption[];
  courses: Course[];
  conflictSlots?: ConflictSlot[];
}) {
  const byId = new Map(courses.flatMap((c) => c.sections.map((s) => [s.id, { s, c }] as const)));
  const conflict = new Set(conflictSlots.map((x) => `${x.day}-${x.hour}`));
  const perDay = hoursPerDay(options);
  const days = new Map<number, Item[]>();
  const online: Item[] = [];
  for (const o of options)
    for (const id of o.sectionIds) {
      const hit = byId.get(id);
      if (!hit) continue;
      const base = { courseCode: o.courseCode, name: hit.c.name, section: hit.s };
      if (hit.s.sessions.length === 0)
        online.push({ ...base, from: 0, to: 0, room: '', instructors: [], conflict: false });
      for (const x of hit.s.sessions) {
        // ardışık saatleri tek satırda topla: 9,10,11 → 09:00–12:00
        const hours = [...x.hours].sort((a, b) => a - b);
        let start = hours[0]!;
        for (let i = 1; i <= hours.length; i++) {
          if (i < hours.length && hours[i] === hours[i - 1]! + 1) continue;
          const end = hours[i - 1]!;
          const list = days.get(x.day) ?? [];
          list.push({
            ...base,
            from: start,
            to: end,
            room: x.room,
            instructors: x.instructors,
            conflict: hours.slice(hours.indexOf(start), i).some((h) => conflict.has(`${x.day}-${h}`)),
          });
          days.set(x.day, list);
          if (i < hours.length) start = hours[i]!;
        }
      }
    }
  return (
    <div className="day-list" data-testid="day-list">
      {[...days.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([day, items]) => (
          <section key={day} className="day">
            <h3>
              {DAY_NAMES[day]}
              {perDay.get(day) ? ` · ${perDay.get(day)} saat` : ''}
            </h3>
            <ul>
              {items
                .sort((a, b) => a.from - b.from)
                .flatMap((it, i, arr) => {
                  // G-086: önceki dersin bitişiyle bu dersin başı arasındaki boşluk
                  const lastEnd = Math.max(-1, ...arr.slice(0, i).map((x) => x.to));
                  const gap = i > 0 ? it.from - lastEnd - 1 : 0;
                  return [
                    ...(gap > 0
                      ? [
                          <li key={`gap-${it.from}`} className="day-gap" data-testid="day-gap">
                            {`${gap} saat boşluk`}
                          </li>,
                        ]
                      : []),
                    <Row key={`${it.section.id}-${it.from}`} it={it} />,
                  ];
                })}
            </ul>
          </section>
        ))}
      {online.length > 0 && (
        <section className="day">
          <h3>Online / saatsiz</h3>
          <ul>
            {online.map((it) => (
              <Row key={it.section.id} it={it} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Row({ it }: { it: Item }) {
  return (
    <li className={`day-item c${colorIndex(it.courseCode)}${it.conflict ? ' is-conflict' : ''}`}>
      {it.to > 0 && (
        <span className="day-time">
          {hourLabel(it.from)}–{hourLabel(it.to + 1)}
        </span>
      )}
      <span className="day-main">
        <b>{it.section.id}</b> <span className="day-kind">{KIND[sectionKind(it.section)]}</span>
        <span className="day-name">{it.name}</span>
        <span className="day-meta">{[it.room, it.instructors.join(', ')].filter(Boolean).join(' · ')}</span>
        {it.conflict && <span className="day-warn">⚠ çakışma</span>}
      </span>
    </li>
  );
}
