import { FIRST_HOUR, type Course } from '../data/schema.ts';
import { emptyMask, orMask, overlapCount } from './masks.ts';
import { buildOptions, type CourseOption } from './options.ts';

export interface ScheduleStats {
  /** Kampüse gelinen gün sayısı */
  days: number;
  /** Aynı gün iki ders arasındaki boş saatlerin toplamı */
  gapHours: number;
  /** İlk dersin başladığı saat (9 = 09:00) */
  earliest: number | null;
  /** Son dersin bittiği saat (17 = 17:00) */
  latestEnd: number | null;
  /** Bilinen AKTS toplamı */
  ects: number;
  /** AKTS'si verilmemiş ders sayısı */
  ectsUnknown: number;
}

/** Programın özet bilgileri (en iyi programı bir bakışta seçmek için). */
export function scheduleStats(options: CourseOption[], courses: Course[]): ScheduleStats {
  let mask = emptyMask();
  for (const o of options) mask = orMask(mask, o.mask);
  let days = 0;
  let gapHours = 0;
  let earliest: number | null = null;
  let latestEnd: number | null = null;
  for (let d = 0; d < 7; d++) {
    const x = mask[d]!;
    if (!x) continue;
    days++;
    const first = 31 - Math.clz32(x & -x);
    const last = 31 - Math.clz32(x);
    let filled = 0;
    for (let y = x; y; y &= y - 1) filled++;
    gapHours += last - first + 1 - filled;
    earliest = Math.min(earliest ?? 99, first + FIRST_HOUR);
    latestEnd = Math.max(latestEnd ?? 0, last + FIRST_HOUR + 1);
  }
  const byCode = new Map(courses.map((c) => [c.code, c]));
  let ects = 0;
  let ectsUnknown = 0;
  for (const o of options) {
    const e = byCode.get(o.courseCode)?.ects ?? byCode.get(o.courseCode)?.detail?.ects;
    if (e) ects += e;
    else ectsUnknown++;
  }
  return { days, gapHours, earliest, latestEnd, ects, ectsUnknown };
}

/** Ders, gösterilen programın boş saatlerine (en az bir section seçeneğiyle) çakışmadan sığar mı? */
export function fitsSchedule(course: Course, options: CourseOption[]): boolean {
  let mask = emptyMask();
  for (const o of options) if (o.courseCode !== course.code) mask = orMask(mask, o.mask);
  return buildOptions(course).some((o) => overlapCount(o.mask, mask) === 0);
}

/** Kayıt günü SIS'e girilecek liste: ders başına bir satır, section kodları sırayla. */
export function registrationList(options: CourseOption[]): string {
  return options
    .map((o) => `${o.courseCode} — ${o.sectionIds.map((id) => id.slice(o.courseCode.length + 1)).join(', ')}`)
    .join('\n');
}
