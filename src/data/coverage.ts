import type { Course } from './schema.ts';

/** K-054: dönem verisinde bölüm kodu başına ders sayısı, çoktan aza. */
export function departmentCoverage(courses: Course[]): { dept: string; count: number }[] {
  const m = new Map<string, number>();
  for (const c of courses) {
    const dept = c.code.split(' ')[0]!;
    m.set(dept, (m.get(dept) ?? 0) + 1);
  }
  return [...m.entries()]
    .map(([dept, count]) => ({ dept, count }))
    .sort((a, b) => b.count - a.count || a.dept.localeCompare(b.dept, 'tr'));
}
