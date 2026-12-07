import { COURSE_CODE_RE, type CurriculumRow } from './parseCurriculum.ts';
import type { PrereqExpr } from '../data/schema.ts';
import { parsePrereq, prereqCodes, unmetParts } from './prereq.ts';

/** unknown: I (eksik), NG gibi sonucu belirsiz notlar — önerilmez, gizlenmez. */
export type CourseState =
  'passed-locked' | 'passed-retakeable' | 'failed' | 'in-progress' | 'not-taken' | 'unknown';

// EX/MUAF: muaf, S/P: başarılı (notsuz), T: transfer — hepsi geçilmiş sayılır.
const LOCKED = new Set(['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'EX', 'MUAF', 'S', 'P', 'T']);
const RETAKEABLE = new Set(['C-', 'D+', 'D']);
const FAILED = new Set(['F', 'FF', 'FX', 'NA', 'FD', 'U']);

/** Bilgi kuralı (proje sahibinden): C ve üstü tekrar alınamaz; C-, D+, D tekrar alınabilir; F kaldı. */
export function gradeState(grade: string | null): CourseState {
  const g = (grade ?? '').trim().toLocaleUpperCase('tr').replace('İ', 'I');
  if (LOCKED.has(g)) return 'passed-locked';
  if (RETAKEABLE.has(g)) return 'passed-retakeable';
  if (FAILED.has(g)) return 'failed';
  if (g === 'IP') return 'in-progress';
  if (g === 'I' || g === 'NG') return 'unknown';
  return 'not-taken';
}

export interface StudentStatus {
  states: Map<string, CourseState>;
  /** SIS'in "Uygun değil" işaretlediği dersler */
  ineligible: Set<string>;
  rows: CurriculumRow[];
  currentYear: number;
  /** Son notlu/IP dönemin sıra numarası: yıl × 2 + (Bahar ? 1 : 0). Hiç yoksa -1. */
  lastOrdinal: number;
}

export const semesterOrdinal = (r: { year: number; semester: 'GÜZ' | 'BAHAR' }) =>
  r.year * 2 + (r.semester === 'BAHAR' ? 1 : 0);

const TERM_ORDER: Record<string, number> = { güz: 1, fall: 1, bahar: 2, spring: 2, yaz: 3, summer: 3 };
function termRank(t: string | null): number {
  const m = /^(\d{4})\/(\S+)$/.exec(t ?? '');
  if (!m) return -1;
  return Number(m[1]) * 10 + (TERM_ORDER[m[2]!.toLocaleLowerCase('tr')] ?? 0);
}

export function buildStatus(rows: CurriculumRow[]): StudentStatus {
  const states = new Map<string, CourseState>();
  const rankOf = new Map<string, number>();
  const ineligible = new Set<string>();
  for (const r of rows) {
    const code = r.takenCode ?? (r.isElectiveSlot ? null : r.item);
    if (r.note.includes('Uygun değil') && !r.isElectiveSlot) ineligible.add(r.item);
    if (!code || !COURSE_CODE_RE.test(code)) continue;
    const rank = termRank(r.lastTerm);
    if ((rankOf.get(code) ?? -2) > rank) continue; // daha yeni kayıt zaten var
    rankOf.set(code, rank);
    states.set(code, gradeState(r.grade));
    // Eşdeğer dersle karşılanan müfredat satırı: satırın kendi kodu da aynı durumu alır (M12).
    if (!r.isElectiveSlot && r.takenCode && r.takenCode !== r.item && COURSE_CODE_RE.test(r.item))
      states.set(r.item, gradeState(r.grade));
  }
  // Seçmeli kalemleri sayma: ileri yıl seçmelisini erken doldurmak dönemi kaydırmasın (M10).
  const graded = rows.filter((r) => r.grade && !r.isElectiveSlot).map(semesterOrdinal);
  const lastOrdinal = graded.length ? Math.max(...graded) : -1;
  const currentYear = lastOrdinal >= 0 ? Math.floor(lastOrdinal / 2) : 1;
  return { states, ineligible, rows, currentYear, lastOrdinal };
}

const SATISFIED: CourseState[] = ['passed-locked', 'passed-retakeable', 'in-progress'];

/** Dersin hazır ön koşul ifadesini (varsa) ya da metnini kullanarak uyarı üretir. */
export function prereqWarningFor(
  c: { prereq?: PrereqExpr; prereqText?: string; detail?: { prereqText?: string } },
  status: StudentStatus,
): string | null {
  const expr = c.prereq ?? parsePrereq(c.prereqText ?? c.detail?.prereqText);
  const unmet = unmetParts(expr, (code) => SATISFIED.includes(status.states.get(code) ?? 'not-taken'));
  return unmet.length ? `Ön koşul ${unmet.join(' ve ')} ders durumunda görünmüyor` : null;
}

/**
 * Ön koşul yalnızca şu an alınan (IP) bir dersle sağlanıyorsa not metni (G-066).
 * O dersten kalınırsa ön koşul geçersiz olur.
 */
export function prereqIpNoteFor(
  c: { prereq?: PrereqExpr; prereqText?: string; detail?: { prereqText?: string } },
  status: StudentStatus,
): string | null {
  const expr = c.prereq ?? parsePrereq(c.prereqText ?? c.detail?.prereqText);
  if (!expr) return null;
  const passed = (code: string) => {
    const s = status.states.get(code);
    return s === 'passed-locked' || s === 'passed-retakeable';
  };
  // Geçilmiş derslerle tek başına sağlanıyorsa not gerekmez.
  if (unmetParts(expr, passed).length === 0) return null;
  if (unmetParts(expr, (code) => SATISFIED.includes(status.states.get(code) ?? 'not-taken')).length)
    return null;
  const ip = prereqCodes(expr).filter((code) => status.states.get(code) === 'in-progress');
  return ip.length
    ? `Ön koşul şu an aldığın ${ip.join(', ')} ile sağlanıyor; o dersten kalırsan geçersiz olur.`
    : null;
}

/** Ön koşul ifadesindeki eksik parçalar için uyarı metni ya da null. Uyarıdır, engel değil. */
export function prereqWarning(prereqText: string | undefined, status: StudentStatus): string | null {
  const unmet = unmetParts(parsePrereq(prereqText), (c) =>
    SATISFIED.includes(status.states.get(c) ?? 'not-taken'),
  );
  return unmet.length ? `Ön koşul ${unmet.join(' ve ')} ders durumunda görünmüyor` : null;
}
