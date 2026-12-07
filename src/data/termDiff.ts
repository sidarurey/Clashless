import type { Course, Term } from './schema.ts';

/** Bir section'ın saat izi (gün ve saatler). Değişirse kayıtlı plan etkilenebilir. */
const sectionPrint = (s: Course['sections'][number]) =>
  JSON.stringify(s.sessions.map((x) => [x.day, x.hours]));

export interface TermDiff {
  added: string[];
  removed: string[];
  changed: string[];
}

/** K-053: eski ve yeni dönem verisi arasında eklenen, silinen ve saati değişen section'lar. */
export function diffTerms(old: Pick<Term, 'courses'>, next: Pick<Term, 'courses'>): TermDiff {
  const map = (t: Pick<Term, 'courses'>) =>
    new Map(t.courses.flatMap((c) => c.sections.map((s) => [s.id, sectionPrint(s)] as const)));
  const a = map(old);
  const b = map(next);
  const sort = (xs: string[]) => xs.sort((x, y) => x.localeCompare(y, 'tr'));
  return {
    added: sort([...b.keys()].filter((id) => !a.has(id))),
    removed: sort([...a.keys()].filter((id) => !b.has(id))),
    changed: sort([...b].filter(([id, p]) => a.has(id) && a.get(id) !== p).map(([id]) => id)),
  };
}

/** Sitede: verilen derslerin section saat izleri (cihazda saklanır, sonraki veriyle karşılaştırılır). */
export function courseFingerprints(courses: Course[], codes: Iterable<string>): Record<string, string> {
  const want = new Set(codes);
  return Object.fromEntries(
    courses
      .filter((c) => want.has(c.code))
      .map((c) => [c.code, JSON.stringify(c.sections.map((s) => [s.id, sectionPrint(s)]))]),
  );
}

/** Saklanan izlere göre saati (ya da section'ları) değişen dersler. Yeni eklenen ders sayılmaz. */
export function changedCourses(before: Record<string, string>, now: Record<string, string>): string[] {
  return Object.keys(now)
    .filter((code) => code in before && before[code] !== now[code])
    .sort((x, y) => x.localeCompare(y, 'tr'));
}
