// Merge sonrası raporlar: G-131 Markdown özet, G-132 tanınmayan ön koşullar, G-141 zorluk şablonu.
import type { Term } from '../src/data/schema.ts';
import { parsePrereq } from '../src/student/prereq.ts';
import { EXPORT_VERSION } from './bookmarklet/exportPage.ts';

/** G-132: ön koşul metni olup çözümlenemeyen dersler */
export function unparsedPrereqs(term: Term): { code: string; text: string }[] {
  return term.courses
    .map((c) => ({ code: c.code, text: c.prereqText ?? c.detail?.prereqText ?? '' }))
    .filter((x) => x.text.trim() && !parsePrereq(x.text));
}

/** G-141: zorluk puanı olmayan dersler için difficulty.json şablonu (bileşenler boş) */
export function difficultyTemplate(term: Term): { code: string; components: never[] }[] {
  return term.courses.filter((c) => !c.difficulty).map((c) => ({ code: c.code, components: [] }));
}

/** G-131: Markdown özet */
export function mergeSummaryMarkdown(term: Term, warnings: string[]): string {
  const sections = term.courses.reduce((n, c) => n + c.sections.length, 0);
  const bad = unparsedPrereqs(term);
  return [
    `# ${term.label} (${term.id}) — merge özeti`,
    '',
    `- Ders: ${term.courses.length}`,
    `- Section: ${sections}`,
    `- Zorluk puanı olmayan ders: ${difficultyTemplate(term).length}`,
    `- Tanınmayan ön koşul: ${bad.length}`,
    `- Uyarı: ${warnings.length}`,
    ...(warnings.length ? ['', '## Uyarılar', '', ...warnings.map((w) => `- ${w}`)] : []),
    ...(bad.length ? ['', '## Tanınmayan ön koşullar', '', ...bad.map((b) => `- ${b.code}: ${b.text}`)] : []),
    '',
  ].join('\n');
}

/** G-130: türü belli olmayan alt section'lar — section-kinds.json doldurmak için { id: "" } listesi */
export function sectionKindCandidates(term: Term): Record<string, string> {
  const out: Record<string, string> = {};
  for (const c of term.courses) for (const s of c.sections) if (s.parent !== null && !s.kind) out[s.id] = '';
  return out;
}

/** G-127: eski yer imi sürümüyle aktarılmış dosyalar (sürüm alanı yok ya da küçük) */
export function oldExports(files: { name: string; data: { exportVersion?: number } }[]): string[] {
  return files.filter((f) => (f.data.exportVersion ?? 1) < EXPORT_VERSION).map((f) => f.name);
}

/** exportVersion alanını veri dosyasından ayırır (çıktıya girmesin). */
export function stripExportVersion<T extends object>(data: T): Omit<T, 'exportVersion'> {
  const { exportVersion: _v, ...rest } = data as T & { exportVersion?: number };
  void _v;
  return rest;
}
