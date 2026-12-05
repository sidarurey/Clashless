import type { Course, Section } from '../data/schema.ts';
import { DAY_SHORT } from './format.ts';

/** Bir section'ın kısa saati: "Pzt 9–11, Per 13" (ardışık saatler aralık olur). */
function sectionTimes(s: Section): string {
  if (s.sessions.length === 0) return 'online';
  return [...s.sessions]
    .sort((a, b) => a.day - b.day || (a.hours[0] ?? 0) - (b.hours[0] ?? 0))
    .flatMap((x) => {
      const ranges: [number, number][] = [];
      for (const h of [...x.hours].sort((a, b) => a - b)) {
        const last = ranges[ranges.length - 1];
        if (last && last[1] === h - 1) last[1] = h;
        else ranges.push([h, h]);
      }
      return ranges.map(([a, b]) => `${DAY_SHORT[x.day]} ${a === b ? a : `${a}–${b}`}`);
    })
    .join(', ');
}

/**
 * Aramada dersin saat özeti: teori section'ları (lab/PS hariç), aynı saattekiler bir kez, en çok `max` tanesi ve
 * kalan sayısı. Örnek: "Cum 14–16 · Cum 9–11".
 */
export function courseTimeSummary(course: Course, max = 3): string {
  const times = [...new Set(course.sections.filter((s) => s.parent === null).map(sectionTimes))];
  const shown = times.slice(0, max).join(' · ');
  return times.length > max ? `${shown} · +${times.length - max} section` : shown;
}
