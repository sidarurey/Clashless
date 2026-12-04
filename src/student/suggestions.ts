import type { Term } from '../data/schema.ts';
import { semesterOrdinal, type StudentStatus } from './status.ts';

export interface ElectiveSlotSuggestion {
  slot: string;
  credits: number;
  /** Listenin dersleri dönem verisinde var mı */
  known: boolean;
  options: string[];
}

export interface Suggestions {
  /** Kalınan (F) ve bu dönem açılan dersler — otomatik zorunlu (alttan) */
  autoRequired: string[];
  /** Mevcut yıla kadar müfredatta olup alınmamış, bu dönem açılan zorunlu dersler */
  curriculum: string[];
  /** Boş seçmeli kalemleri ve bu dönem açılan uygun dersler */
  electiveSlots: ElectiveSlotSuggestion[];
}

const ALL_ELECTIVES = 'Tüm Seçmeli Dersler Listesi';
const byTr = (a: string, b: string) => a.localeCompare(b, 'tr');

export function buildSuggestions(status: StudentStatus, term: Term): Suggestions {
  const offered = new Set(term.courses.map((c) => c.code));
  const state = (code: string) => status.states.get(code) ?? 'not-taken';
  const selectable = (code: string) => {
    const s = state(code);
    return (
      offered.has(code) && s !== 'passed-locked' && s !== 'in-progress' && s !== 'failed' && s !== 'unknown'
    );
  };

  const autoRequired = [...status.states.entries()]
    .filter(([code, s]) => s === 'failed' && offered.has(code))
    .map(([code]) => code)
    .sort(byTr);

  // Son notlu dönemden bir sonraki döneme kadar (kayıt olunacak dönem) alınmamış zorunlu dersler.
  const until =
    status.lastOrdinal >= 0 ? status.lastOrdinal + 1 : semesterOrdinal({ year: 1, semester: 'BAHAR' });
  const curriculum = status.rows
    .filter(
      (r) =>
        !r.isElectiveSlot &&
        semesterOrdinal(r) <= until &&
        state(r.item) === 'not-taken' &&
        (!r.takenCode || state(r.takenCode) === 'not-taken'),
    )
    .map((r) => r.item)
    .filter((code) => offered.has(code))
    .sort(byTr);

  const inCurriculum = new Set(status.rows.flatMap((r) => [r.item, r.takenCode ?? '']).filter(Boolean));
  const lists = new Map((term.electiveLists ?? []).map((l) => [l.name, l.codes]));
  const electiveSlots = status.rows
    .filter((r) => r.isElectiveSlot && !r.takenCode)
    .map((r) => {
      if (r.item === ALL_ELECTIVES) {
        const options = [...offered].filter((c) => !inCurriculum.has(c) && selectable(c)).sort(byTr);
        return { slot: r.item, credits: r.credits, known: true, options };
      }
      const codes = lists.get(r.item);
      return {
        slot: r.item,
        credits: r.credits,
        known: Boolean(codes),
        options: (codes ?? []).filter(selectable).sort(byTr),
      };
    });

  return { autoRequired, curriculum, electiveSlots };
}
