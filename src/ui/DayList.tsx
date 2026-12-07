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
              {groupConflicts(items).flatMap((g, i, arr) => {
                // G-086: önceki dersin bitişiyle bu dersin başı arasındaki boşluk
                const from = Math.min(...g.map((x) => x.from));
                const lastEnd = Math.max(-1, ...arr.slice(0, i).flatMap((p) => p.map((x) => x.to)));
                const gap = i > 0 ? from - lastEnd - 1 : 0;
                const gapRow =
                  gap > 0
                    ? [
                        <li key={`gap-${from}`} className="day-gap" data-testid="day-gap">
                          {`${gap} saat boşluk`}
                        </li>,
                      ]
                    : [];
                if (g.length === 1)
                  return [...gapRow, <Row key={`${g[0]!.section.id}-${from}`} it={g[0]!} />];
                // G-087: çakışan dersler tek uyarı kartında
                const codes = [...new Set(g.map((x) => x.courseCode))].join(' ve ');
                return [
                  ...gapRow,
                  <li key={`conflict-${from}`} className="day-conflict" data-testid="day-conflict">
                    <p className="day-warn">{`⚠ Çakışma: ${codes}`}</p>
                    <ul>
                      {g.map((it) => (
                        <Row key={`${it.section.id}-${it.from}`} it={it} hideWarn />
                      ))}
                    </ul>
                  </li>,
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

/** Saate göre sıralar; zaman aralığı örtüşen çakışmalı satırları bir grupta toplar. */
function groupConflicts(items: Item[]): Item[][] {
  const out: Item[][] = [];
  let end = -1;
  for (const it of [...items].sort((a, b) => a.from - b.from)) {
    const last = out[out.length - 1];
    if (last && it.conflict && last.some((x) => x.conflict) && it.from <= end) {
      last.push(it);
      end = Math.max(end, it.to);
    } else {
      out.push([it]);
      end = it.to;
    }
  }
  return out;
}

function Row({ it, hideWarn = false }: { it: Item; hideWarn?: boolean }) {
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
        {it.conflict && !hideWarn && <span className="day-warn">⚠ çakışma</span>}
      </span>
    </li>
  );
}
