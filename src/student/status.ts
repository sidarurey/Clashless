import { COURSE_CODE_RE, type CurriculumRow } from './parseCurriculum.ts';

export type CourseState = 'passed-locked' | 'passed-retakeable' | 'failed' | 'in-progress' | 'not-taken';

const LOCKED = new Set(['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C']);
const RETAKEABLE = new Set(['C-', 'D+', 'D']);
const FAILED = new Set(['F', 'FF', 'FX', 'NA', 'FD']);

/** Bilgi kuralı (proje sahibinden): C ve üstü tekrar alınamaz; C-, D+, D tekrar alınabilir; F kaldı. */
export function gradeState(grade: string | null): CourseState {
  const g = (grade ?? '').trim().toUpperCase();
  if (LOCKED.has(g)) return 'passed-locked';
  if (RETAKEABLE.has(g)) return 'passed-retakeable';
  if (FAILED.has(g)) return 'failed';
  if (g === 'IP') return 'in-progress';
  return 'not-taken';
}

export interface StudentStatus {
  states: Map<string, CourseState>;
  /** SIS'in "Uygun değil" işaretlediği dersler */
  ineligible: Set<string>;
  rows: CurriculumRow[];
  currentYear: number;
}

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
  }
  const ipYears = rows.filter((r) => r.grade === 'IP').map((r) => r.year);
  const gradedYears = rows.filter((r) => r.grade).map((r) => r.year);
  const currentYear = ipYears.length
    ? Math.max(...ipYears)
    : gradedYears.length
      ? Math.max(...gradedYears) + 1
      : 1;
  return { states, ineligible, rows, currentYear };
}

const SATISFIED: CourseState[] = ['passed-locked', 'passed-retakeable', 'in-progress'];

/** Uyarı metni ya da null. "veya" içeren ön koşulda biri yeterli, yoksa hepsi gerekir. */
export function prereqWarning(
  prereqCodes: string[],
  prereqText: string | undefined,
  status: StudentStatus,
): string | null {
  if (prereqCodes.length === 0) return null;
  const ok = (c: string) => SATISFIED.includes(status.states.get(c) ?? 'not-taken');
  const anyOf = /\bveya\b|\bor\b/i.test(prereqText ?? '');
  if (anyOf ? prereqCodes.some(ok) : prereqCodes.every(ok)) return null;
  const missing = anyOf ? prereqCodes : prereqCodes.filter((c) => !ok(c));
  return `Ön koşul ${missing.join(anyOf ? ' veya ' : ', ')} ders durumunda görünmüyor`;
}
