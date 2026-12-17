import { FIRST_HOUR, type Course, type Day } from '../data/schema.ts';
import { emptyMask, orMask, overlapCount } from './masks.ts';
import { buildOptions, type CourseOption } from './options.ts';

export interface ScheduleStats {
  /** Kampüse gelinen gün sayısı */
  days: number;
  /** Aynı gün iki ders arasındaki boş saatlerin toplamı */
  gapHours: number;
  /** Haftalık ders saati (her ders saati 1 saat; çakışan saat bir kez sayılır) */
  weeklyHours: number;
  /** İlk dersin başladığı saat (9 = 09:00) */
  earliest: number | null;
  /** Son dersin bittiği saat (17 = 17:00) */
  latestEnd: number | null;
  /** Bilinen AKTS toplamı */
  ects: number;
  /** AKTS'si verilmemiş ders sayısı */
  ectsUnknown: number;
  /** G-049: ders olan her gün ilk başlangıç–son bitiş saati */
  dayRanges: { day: number; from: number; to: number }[];
}

/** Programın özet bilgileri (en iyi programı bir bakışta seçmek için). */
export function scheduleStats(options: CourseOption[], courses: Course[]): ScheduleStats {
  const byCode = new Map(courses.map((c) => [c.code, c]));
  const online = new Set(courses.flatMap((c) => c.sections.filter((s) => s.online).map((s) => s.id)));
  let mask = emptyMask();
  // G-026: online section kampüs gününe ve boşluğa sayılmaz (ders saatine sayılır).
  let campus = emptyMask();
  for (const o of options) {
    mask = orMask(mask, o.mask);
    for (const p of o.parts) if (!online.has(p.sectionId)) campus = orMask(campus, p.mask);
  }
  let days = 0;
  let gapHours = 0;
  let weeklyHours = 0;
  let earliest: number | null = null;
  let latestEnd: number | null = null;
  const dayRanges: ScheduleStats['dayRanges'] = [];
  for (let d = 0; d < 7; d++) {
    const x = mask[d]!;
    if (!x) continue;
    let filled = 0;
    for (let y = x; y; y &= y - 1) filled++;
    weeklyHours += filled;
    const c = campus[d]!;
    if (c) {
      days++;
      const cFirst = 31 - Math.clz32(c & -c);
      const cLast = 31 - Math.clz32(c);
      let cFilled = 0;
      for (let y = c; y; y &= y - 1) cFilled++;
      gapHours += cLast - cFirst + 1 - cFilled;
    }
    const first = 31 - Math.clz32(x & -x);
    const last = 31 - Math.clz32(x);
    earliest = Math.min(earliest ?? 99, first + FIRST_HOUR);
    latestEnd = Math.max(latestEnd ?? 0, last + FIRST_HOUR + 1);
    dayRanges.push({ day: d, from: first + FIRST_HOUR, to: last + FIRST_HOUR + 1 });
  }
  let ects = 0;
  let ectsUnknown = 0;
  for (const o of options) {
    const e = byCode.get(o.courseCode)?.ects ?? byCode.get(o.courseCode)?.detail?.ects;
    if (e) ects += e;
    else ectsUnknown++;
  }
  return { days, gapHours, weeklyHours, earliest, latestEnd, ects, ectsUnknown, dayRanges };
}

/** Dönemde dersi olan hafta sonu günleri (5 = Cumartesi, 6 = Pazar), sıralı. */
export function weekendDays(courses: Course[]): Day[] {
  const days = new Set<Day>();
  for (const c of courses)
    for (const sec of c.sections) for (const s of sec.sessions) if (s.day >= 5) days.add(s.day);
  return [...days].sort();
}

/** Ders, gösterilen programın boş saatlerine (en az bir section seçeneğiyle) çakışmadan sığar mı? */
export function fitsSchedule(course: Course, options: CourseOption[]): boolean {
  let mask = emptyMask();
  for (const o of options) if (o.courseCode !== course.code) mask = orMask(mask, o.mask);
  return buildOptions(course).some((o) => overlapCount(o.mask, mask) === 0);
}

/** SIS sırası için ders kümeleri: alttan (zorunlu tekrar) ve seçmeli. Geri kalanlar dönem paketidir. */
export interface RegistrationSets {
  retakes?: ReadonlySet<string>;
  electives?: ReadonlySet<string>;
}

export type RegistrationStep = 'alttan' | 'paket' | 'secmeli';

/**
 * SIS önce alttan dersleri aldırır, sonra dönemin paketini seçtirir; seçmeliler en son (dolabilir).
 * Alttan olan bir ders seçmeli kümesinde de olsa alttan sayılır. Boş adımlar atlanır.
 */
export function registrationGroups(
  options: CourseOption[],
  sets: RegistrationSets,
): { step: RegistrationStep; options: CourseOption[] }[] {
  const isRetake = (code: string) => sets.retakes?.has(code) ?? false;
  const isElective = (code: string) => !isRetake(code) && (sets.electives?.has(code) ?? false);
  const groups: { step: RegistrationStep; options: CourseOption[] }[] = [
    { step: 'alttan', options: options.filter((o) => isRetake(o.courseCode)) },
    { step: 'paket', options: options.filter((o) => !isRetake(o.courseCode) && !isElective(o.courseCode)) },
    { step: 'secmeli', options: options.filter((o) => isElective(o.courseCode)) },
  ];
  return groups.filter((g) => g.options.length > 0);
}

const LIST_TITLES: Record<RegistrationStep, string> = {
  alttan: '1. Alttan',
  paket: '2. Paket',
  secmeli: '3. Seçmeli',
};

/**
 * Kayıt günü SIS'e girilecek liste: ders başına bir satır, section kodları sırayla. Kümeler verilir ve birden çok
 * adım varsa liste SIS sırasıyla başlıklara ayrılır (1. Alttan / 2. Paket / 3. Seçmeli).
 */
export function registrationList(options: CourseOption[], sets?: RegistrationSets): string {
  const line = (o: CourseOption) =>
    `${o.courseCode} — ${o.sectionIds.map((id) => id.slice(o.courseCode.length + 1)).join(', ')}`;
  const groups = sets ? registrationGroups(options, sets) : [];
  if (groups.length < 2) return (groups[0]?.options ?? options).map(line).join('\n');
  return groups.map((g) => `${LIST_TITLES[g.step]}\n${g.options.map(line).join('\n')}`).join('\n\n');
}

export type SortKey = 'puan' | 'gun' | 'bosluk' | 'gec';
export const SORT_LABELS: Record<SortKey, string> = {
  puan: 'Tercihlerime göre',
  gun: 'En az gün',
  bosluk: 'En az boşluk',
  gec: 'En geç başlayan',
};

/** Programları seçilen ölçüte göre sıralar; eşitlikte çözücünün puan sırası korunur (kararlı). */
export function sortSchedules<T extends { options: CourseOption[] }>(
  schedules: T[],
  key: SortKey,
  courses: Course[],
): T[] {
  if (key === 'puan') return schedules;
  const stats = new Map(schedules.map((s) => [s, scheduleStats(s.options, courses)]));
  const value = (s: T) => {
    const x = stats.get(s)!;
    if (key === 'gun') return x.days * 100 + x.gapHours;
    if (key === 'bosluk') return x.gapHours * 100 + x.days;
    return -(x.earliest ?? 99);
  };
  return schedules
    .map((s, i) => ({ s, i, v: value(s) }))
    .sort((a, b) => a.v - b.v || a.i - b.i)
    .map((x) => x.s);
}

/** Derslik kodundan kampüs: "S-E1 305" → "S". Biçim tanınmazsa null. */
const campusOf = (room: string) => /^([A-ZÇĞİÖŞÜ]{1,3})-/.exec(room.trim())?.[1] ?? null;

/** Aynı gün, arada boş saat olmadan farklı kampüse geçilen yerler (yetişmek zor olabilir). */
export function campusChanges(
  options: CourseOption[],
  courses: Course[],
): { day: number; hour: number; from: string; to: string }[] {
  const byId = new Map(courses.flatMap((c) => c.sections.map((s) => [s.id, s] as const)));
  const at = new Map<string, string>(); // "gün-saat" → kampüs
  for (const o of options)
    for (const id of o.sectionIds)
      for (const x of byId.get(id)?.sessions ?? []) {
        const campus = campusOf(x.room);
        if (campus) for (const h of x.hours) at.set(`${x.day}-${h}`, campus);
      }
  const out: { day: number; hour: number; from: string; to: string }[] = [];
  for (let d = 0; d < 7; d++)
    for (let h = 10; h <= 22; h++) {
      const prev = at.get(`${d}-${h - 1}`);
      const cur = at.get(`${d}-${h}`);
      if (prev && cur && prev !== cur) out.push({ day: d, hour: h, from: prev, to: cur });
    }
  return out;
}

/** Gün başına ders saati (gün gün liste başlıkları için). */
export function hoursPerDay(options: CourseOption[]): Map<number, number> {
  let mask = emptyMask();
  for (const o of options) mask = orMask(mask, o.mask);
  const out = new Map<number, number>();
  for (let d = 0; d < 7; d++) {
    let n = 0;
    for (let y = mask[d]!; y; y &= y - 1) n++;
    if (n) out.set(d, n);
  }
  return out;
}

/** Programın kimliği: seçilen tüm section'lar (sıralı). Favoriler bununla tutulur. */
export const scheduleKey = (s: { options: CourseOption[] }) =>
  s.options
    .flatMap((o) => o.sectionIds)
    .sort()
    .join('|');

/**
 * "Section dolarsa": diğer dersler aynen kalırken bu dersin alınabileceği diğer section takımları
 * (bulunan programlar içinden). Ders kodu → section kimliği dizileri.
 */
export function alternativesFor(
  current: { options: CourseOption[] },
  schedules: { options: CourseOption[] }[],
): Map<string, string[][]> {
  const sig = (o: CourseOption) => o.sectionIds.join('+');
  const mine = new Map(current.options.map((o) => [o.courseCode, sig(o)]));
  const out = new Map<string, string[][]>(current.options.map((o) => [o.courseCode, []]));
  for (const s of schedules) {
    if (s.options.length !== current.options.length) continue;
    const diff = s.options.filter((o) => mine.get(o.courseCode) !== sig(o));
    if (diff.length !== 1 || !mine.has(diff[0]!.courseCode)) continue;
    const list = out.get(diff[0]!.courseCode)!;
    if (!list.some((x) => x.join('+') === sig(diff[0]!))) list.push([...diff[0]!.sectionIds]);
  }
  return out;
}

/**
 * G-038: aynı teori section'larıyla yalnız lab/PS'i farklı olan programlar (dizinleri).
 * Teori section'ı kimlikte "/" olmayan section'dır.
 */
export function labVariants(
  current: { options: CourseOption[] },
  schedules: { options: CourseOption[] }[],
): number[] {
  const theory = (s: { options: CourseOption[] }) =>
    s.options
      .flatMap((o) => o.sectionIds.filter((id) => !id.includes('/')))
      .sort()
      .join('|');
  const mine = theory(current);
  const me = scheduleKey(current);
  return schedules
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => theory(s) === mine && scheduleKey(s) !== me)
    .map(({ i }) => i);
}
