import type { Term } from '../data/schema.ts';
import { semesterOrdinal, type StudentStatus } from './status.ts';

export interface ElectiveSlotSuggestion {
  slot: string;
  credits: number;
  /** Listenin dersleri dönem verisinde var mı */
  known: boolean;
  options: string[];
  /** Bu boşlukta daha önce alınıp kalınan ders: aynısı da başka biri de seçilebilir */
  failedCode?: string;
}

/** Düşük notla (C-/D+/D) geçilen seçmeli: not yükseltmek için aynı listeden herhangi bir ders alınabilir. */
export interface ImprovableSlot extends ElectiveSlotSuggestion {
  passedCode: string;
  grade: string;
}

export interface Suggestions {
  /** Kalınan (F) ve bu dönem açılan dersler — otomatik zorunlu (alttan) */
  autoRequired: string[];
  /** Mevcut yıla kadar müfredatta olup alınmamış, bu dönem açılan zorunlu dersler */
  curriculum: string[];
  /** Boş (ya da kalındığı için yeniden açılan) seçmeli kalemleri ve bu dönem açılan uygun dersler */
  electiveSlots: ElectiveSlotSuggestion[];
  /** İsteğe bağlı: not yükseltmek için yeniden doldurulabilecek seçmeli kalemleri */
  improvable: ImprovableSlot[];
  /** Alınması gereken (alttan ya da müfredata göre) ama bu dönem açılmayan zorunlu dersler */
  notOffered: string[];
}

/**
 * Kalınınca aynısı alınmak zorunda olan dersler: zorunlu (müfredat) satırlarındaki F'ler.
 * Seçmeli kaleminde kalınan ders zorunlu değildir; boşluk yeniden açılır (proje sahibinden kural).
 */
export function requiredRetakes(status: StudentStatus): Set<string> {
  const out = new Set<string>();
  for (const r of status.rows) {
    if (r.isElectiveSlot) continue;
    const code = r.takenCode ?? r.item;
    if (status.states.get(code) === 'failed') out.add(code);
  }
  return out;
}

/**
 * Sepetteki dersleri seçmeli boşluklarına yerleştirir: her boşluğa en fazla bir ders.
 * Önce belirli listeler, sonra "Tüm Seçmeli" doldurulur. Dönüş: boşluk sırasıyla yerleşen ders (yoksa null).
 */
export function assignSlots(slots: ElectiveSlotSuggestion[], cart: string[]): (string | null)[] {
  const used = new Set<string>();
  const out: (string | null)[] = slots.map(() => null);
  const order = slots
    .map((s, i) => ({ s, i }))
    .sort((a, b) => Number(a.s.slot === ALL_ELECTIVES) - Number(b.s.slot === ALL_ELECTIVES) || a.i - b.i);
  for (const { s, i } of order) {
    const hit = cart.find((code) => !used.has(code) && s.options.includes(code));
    if (hit) {
      used.add(hit);
      out[i] = hit;
    }
  }
  return out;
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

  const retakes = [...requiredRetakes(status)];
  const autoRequired = retakes.filter((code) => offered.has(code)).sort(byTr);

  // Son notlu dönemden bir sonraki döneme kadar (kayıt olunacak dönem) alınmamış zorunlu dersler.
  const until =
    status.lastOrdinal >= 0 ? status.lastOrdinal + 1 : semesterOrdinal({ year: 1, semester: 'BAHAR' });
  const due = status.rows
    .filter(
      (r) =>
        !r.isElectiveSlot &&
        semesterOrdinal(r) <= until &&
        state(r.item) === 'not-taken' &&
        (!r.takenCode || state(r.takenCode) === 'not-taken'),
    )
    .map((r) => r.item);
  const curriculum = due.filter((code) => offered.has(code)).sort(byTr);
  const notOffered = [...new Set([...retakes, ...due])].filter((code) => !offered.has(code)).sort(byTr);

  const inCurriculum = new Set(status.rows.flatMap((r) => [r.item, r.takenCode ?? '']).filter(Boolean));
  const lists = new Map((term.electiveLists ?? []).map((l) => [l.name, l.codes]));
  const slotFor = (item: string, credits: number, extra: string | null) => {
    const withExtra = (codes: string[]) =>
      extra && offered.has(extra) && !codes.includes(extra) ? [...codes, extra].sort(byTr) : codes;
    if (item === ALL_ELECTIVES) {
      const options = [...offered].filter((c) => !inCurriculum.has(c) && selectable(c)).sort(byTr);
      return { slot: item, credits, known: true, options: withExtra(options) };
    }
    const codes = lists.get(item);
    return {
      slot: item,
      credits,
      known: Boolean(codes),
      options: withExtra((codes ?? []).filter(selectable).sort(byTr)),
    };
  };
  // Boş kalemler ve kalınan seçmelinin kalemi (yeniden açılır; kalınan ders de seçenekler arasında).
  const electiveSlots = status.rows
    .filter((r) => r.isElectiveSlot && (!r.takenCode || state(r.takenCode) === 'failed'))
    .map((r) => ({
      ...slotFor(r.item, r.credits, r.takenCode),
      ...(r.takenCode ? { failedCode: r.takenCode } : {}),
    }));
  const improvable = status.rows
    .filter((r) => r.isElectiveSlot && r.takenCode && state(r.takenCode) === 'passed-retakeable')
    .map((r) => ({
      ...slotFor(r.item, r.credits, r.takenCode),
      passedCode: r.takenCode!,
      grade: r.grade ?? '',
    }));

  return { autoRequired, curriculum, electiveSlots, improvable, notOffered };
}
