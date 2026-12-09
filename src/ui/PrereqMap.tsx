import type { Course } from '../data/schema.ts';
import { prereqLevels, unlocks } from '../student/progress.ts';

const COL = 120;
const ROW = 26;

export function PrereqMap({ code, courses }: { code: string; courses: Course[] }) {
  const levels = prereqLevels(code, courses);
  if (levels.length < 2) return null;
  const rows = Math.max(...levels.map((l) => l.length));
  const W = levels.length * COL;
  const H = rows * ROW + 8;
  const pos = new Map<string, { x: number; y: number }>();
  levels.forEach((l, i) => l.forEach((c, j) => pos.set(c, { x: i * COL + 4, y: j * ROW + 4 })));
  const edges: [string, string][] = [];
  for (let i = 1; i < levels.length; i++)
    for (const to of levels[i]!)
      for (const from of levels[i - 1]!) if (unlocks(from, courses).includes(to)) edges.push([from, to]);
  return (
    <svg
      className="prereq-map"
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      role="img"
      aria-label={`${code} geçilince açılan dersler: ${levels.slice(1).flat().join(', ')}`}
    >
      {edges.map(([a, b]) => {
        const p = pos.get(a)!;
        const q = pos.get(b)!;
        return (
          <line
            key={`${a}-${b}`}
            x1={p.x + 92}
            y1={p.y + 10}
            x2={q.x}
            y2={q.y + 10}
            stroke="currentColor"
            strokeOpacity={0.4}
          />
        );
      })}
      {[...pos.entries()].map(([c, p]) => (
        <g key={c}>
          <rect
            x={p.x}
            y={p.y}
            width={92}
            height={20}
            rx={4}
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.5}
          />
          <text x={p.x + 46} y={p.y + 14} textAnchor="middle" fontSize={11} fill="currentColor">
            {c}
          </text>
        </g>
      ))}
    </svg>
  );
}
