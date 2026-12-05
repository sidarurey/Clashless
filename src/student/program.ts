import type { Program } from '../data/schema.ts';
import { COURSE_CODE_RE, type CurriculumRow } from './parseCurriculum.ts';
import { semesterOrdinal, type StudentStatus } from './status.ts';

/**
 * "Bölümünü seç": ders durumunu yapıştırmayan öğrenci için yalnız seçtiği dönemin müfredat satırları.
 * Not bilinmediğinden hiçbir ders geçilmiş/kalınmış sayılmaz; öneriler o dönemin zorunluları ve seçmeli boşluklarıdır.
 */
export function programStatus(program: Program, year: number, semester: 'GÜZ' | 'BAHAR'): StudentStatus {
  const sem = program.semesters.find((s) => s.year === year && s.semester === semester);
  const rows: CurriculumRow[] = (sem?.items ?? []).map((x) => ({
    year,
    semester,
    item: x.item,
    isElectiveSlot: !COURSE_CODE_RE.test(x.item),
    credits: x.credits,
    lastTerm: null,
    takenCode: null,
    grade: null,
    note: '',
  }));
  return {
    states: new Map(),
    ineligible: new Set(),
    rows,
    currentYear: year,
    // Öneriler "son dönem + 1"e kadar gider: seçilen dönemin bir öncesi son dönem sayılır.
    lastOrdinal: semesterOrdinal({ year, semester }) - 1,
  };
}
