import type { Course, Section } from '../data/schema.ts';
import { DAY_SHORT, hourLabel } from './format.ts';

/** Section'ın gün ve ardışık saat aralıkları, gün sırasıyla. */
function dayRanges(s: Section): { day: Section['sessions'][number]['day']; from: number; to: number }[] {
  return [...s.sessions]
    .sort((a, b) => a.day - b.day || (a.hours[0] ?? 0) - (b.hours[0] ?? 0))
    .flatMap((x) => {
      const ranges: [number, number][] = [];
      for (const h of [...x.hours].sort((a, b) => a - b)) {
        const last = ranges[ranges.length - 1];
        if (last && last[1] === h - 1) last[1] = h;
        else ranges.push([h, h]);
      }
      return ranges.map(([from, to]) => ({ day: x.day, from, to }));
    });
}

/** Bir section'ın kısa saati: "Pzt 9–11, Per 13". */
function sectionTimes(s: Section): string {
  if (s.sessions.length === 0) return 'online';
  return dayRanges(s)
    .map((r) => `${DAY_SHORT[r.day]} ${r.from === r.to ? r.from : `${r.from}–${r.to}`}`)
    .join(', ');
}

/** Kayıt modunda seçilen section takımının saatleri: "Pzt 09:00–11:50, Per 13:00–14:50". */
export function sectionsTimeLabel(course: Course, sectionIds: string[]): string {
  return sectionIds
    .flatMap((id) => {
      const s = course.sections.find((x) => x.id === id);
      if (!s) return [];
      if (s.sessions.length === 0) return ['online'];
      return dayRanges(s).map(
        (r) => `${DAY_SHORT[r.day]} ${hourLabel(r.from)}–${String(r.to).padStart(2, '0')}:50`,
      );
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
