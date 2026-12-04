import { sectionKind, type Course, type Section } from '../data/schema.ts';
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
  const subs = course.sections.filter((s) => s.parent !== null);
  const out: CourseOption[] = [];
  for (const lec of lectures) {
    const lecMask = sessionsToMask(lec.sessions);
    const own = subs.filter((l) => l.parent === lec.code);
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
    // Alt section'lar türe göre gruplanır (lab, ps, uygulama); her gruptan bir tane seçilir.
    const pool = opts.allowCrossLab ? subs : own;
    const kinds = [...new Set(own.map((s) => sectionKind(s)))];
    const groups = kinds.map((k) =>
      pool
        .filter((s) => sectionKind(s) === k)
        .map((s) => ({ s, mask: sessionsToMask(s.sessions) }))
        // Kendi teorisiyle çakışan alt section seçilemez (öğrenci aynı anda iki yerde olamaz).
        .filter((x) => overlapCount(lecMask, x.mask) === 0),
    );
    const combine = (i: number, picked: { s: Section; mask: WeekMask }[]) => {
      if (i === groups.length) {
        let mask = lecMask;
        for (const p of picked) mask = orMask(mask, p.mask);
        out.push({
          courseCode: course.code,
          sectionIds: [lec.id, ...picked.map((p) => p.s.id)],
          mask,
          crossLab: picked.some((p) => p.s.parent !== lec.code),
          parts: [
            { sectionId: lec.id, mask: lecMask },
            ...picked.map((p) => ({ sectionId: p.s.id, mask: p.mask })),
          ],
        });
        return;
      }
      for (const g of groups[i]!) {
        if (picked.some((p) => overlapCount(p.mask, g.mask) > 0)) continue; // lab ile PS çakışamaz
        combine(i + 1, [...picked, g]);
      }
    };
    combine(0, []);
  }
  return out;
}
