import type { Course } from '../data/schema.ts';
import { orMask, overlapCount, sessionsToMask, type WeekMask } from './masks.ts';

export interface CourseOption {
  courseCode: string;
  sectionIds: string[];
  mask: WeekMask;
  /** Lab başka bir teori şubesinden alındı (hoca onayı gerekir). */
  crossLab: boolean;
  /** Seçeneği oluşturan şubelerin ayrı maskeleri (uyarılarda hangi şubenin çakıştığını söylemek için). */
  parts: { sectionId: string; mask: WeekMask }[];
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
      out.push({
        courseCode: course.code,
        sectionIds: [lec.id],
        mask: lecMask,
        crossLab: false,
        parts: [{ sectionId: lec.id, mask: lecMask }],
      });
      continue;
    }
    for (const lab of candidates) {
      const labMask = sessionsToMask(lab.sessions);
      // Kendi teorisiyle çakışan lab seçilemez (öğrenci aynı anda iki yerde olamaz).
      if (overlapCount(lecMask, labMask) > 0) continue;
      out.push({
        courseCode: course.code,
        sectionIds: [lec.id, lab.id],
        mask: orMask(lecMask, labMask),
        crossLab: lab.parent !== lec.code,
        parts: [
          { sectionId: lec.id, mask: lecMask },
          { sectionId: lab.id, mask: labMask },
        ],
      });
    }
  }
  return out;
}
