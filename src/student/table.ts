import { semesterLabel } from '../data/termLabel.ts';
// Ders durumu tablosu: yapıştırılan SIS müfredatının satırları, okunur hâlde. Yalnız tarayıcıda; hiçbir yere gitmez.
import type { CurriculumRow } from './parseCurriculum.ts';
import { gradeState, type CourseState } from './status.ts';

export interface StatusTableRow {
  /** "1. yıl Güz" */
  term: string;
  /** "AA 101" ya da seçmeli kalemde "Fakülte Listesi → BB 210" */
  course: string;
  grade: string;
  state: string;
}

const STATE_LABEL: Record<CourseState, string> = {
  'passed-locked': 'Geçti',
  'passed-retakeable': 'Geçti (tekrar alınabilir)',
  failed: 'Alttan',
  'in-progress': 'Sürüyor',
  'not-taken': 'Alınmadı',
  unknown: 'Belirsiz',
};

/** Her müfredat satırı için dönem, ders, not ve durum; durum o satırın kendi notundan. */
export function statusTableRows(rows: CurriculumRow[]): StatusTableRow[] {
  return rows.map((r) => {
    const state = gradeState(r.grade);
    const emptySlot = r.isElectiveSlot && !r.takenCode && state === 'not-taken';
    return {
      term: semesterLabel(r.year, r.semester),
      course: r.isElectiveSlot && r.takenCode ? `${r.item} → ${r.takenCode}` : r.item,
      grade: r.grade ?? '',
      state: emptySlot ? 'Seçmeli boşluk' : STATE_LABEL[state],
    };
  });
}
