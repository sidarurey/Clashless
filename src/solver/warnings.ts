import type { Day, Section } from '../data/schema.ts';
import { overlapSlots, sessionsToMask } from './masks.ts';
import type { CourseOption } from './options.ts';

export interface SectionWarning {
  courseCode: string;
  sectionId: string;
  slots: { day: Day; hour: number }[];
}

/** Bir şube seçilmeden önce, sepette seçili diğer derslerle hangi saatlerde çakışacağını söyler. */
export function warningsForSection(
  section: Section,
  courseCode: string,
  chosen: CourseOption[],
): SectionWarning[] {
  const mask = sessionsToMask(section.sessions);
  const out: SectionWarning[] = [];
  for (const opt of chosen) {
    if (opt.courseCode === courseCode) continue;
    for (const part of opt.parts) {
      const slots = overlapSlots(mask, part.mask);
      if (slots.length) out.push({ courseCode: opt.courseCode, sectionId: part.sectionId, slots });
    }
  }
  return out;
}
