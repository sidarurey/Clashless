import type { Course } from '../data/schema.ts';
import { orMask, sessionsToMask, type WeekMask } from './masks.ts';

export interface CourseOption {
  courseCode: string;
  sectionIds: string[];
  mask: WeekMask;
  /** Lab başka bir teori şubesinden alındı (hoca onayı gerekir). */
  crossLab: boolean;
}

/**
 * Bir ders için seçilebilir (teori + en fazla bir lab/PS) kombinasyonları.
 * Bir teori şubesinin tüm alt şubeleri tek grup sayılır: veri lab/PS ayrımı vermiyor.
 */
export function buildOptions(course: Course, opts: { allowCrossLab?: boolean } = {}): CourseOption[] {
  const lectures = course.sections.filter((s) => s.parent === null);
  const labs = course.sections.filter((s) => s.parent !== null);
  const out: CourseOption[] = [];
  for (const lec of lectures) {
    const lecMask = sessionsToMask(lec.sessions);
    const own = labs.filter((l) => l.parent === lec.code);
    const candidates = opts.allowCrossLab ? labs : own;
    if (own.length === 0) {
      out.push({ courseCode: course.code, sectionIds: [lec.id], mask: lecMask, crossLab: false });
      continue;
    }
    for (const lab of candidates) {
      out.push({
        courseCode: course.code,
        sectionIds: [lec.id, lab.id],
        mask: orMask(lecMask, sessionsToMask(lab.sessions)),
        crossLab: lab.parent !== lec.code,
      });
    }
  }
  return out;
}
