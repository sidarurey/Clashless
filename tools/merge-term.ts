import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseTerm, type Course, type Term } from '../src/data/schema.ts';

export interface TermMeta {
  id: string;
  label: string;
  updatedAt: string;
}

/** Ders JSON'larını tek dönem dosyasında birleştirir; geçersiz veride Error fırlatır. */
export function mergeCourses(
  courses: (Course & { termId?: string })[],
  meta: TermMeta,
): { term: Term; warnings: string[] } {
  const warnings: string[] = [];
  const byCode = new Map<string, Course>();
  for (const raw of courses) {
    const { termId, ...c } = raw;
    if (termId !== undefined && termId !== meta.id)
      throw new Error(`${c.code}: dosya ${termId} dönemine ait, beklenen ${meta.id}`);
    if (byCode.has(c.code)) warnings.push(`${c.code} iki kez geldi; sonuncusu kullanıldı.`);
    byCode.set(c.code, c);
  }
  const sorted = [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code, 'tr'));
  const term = parseTerm({ ...meta, courses: sorted });
  return { term, warnings };
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
}

function main() {
  const id = arg('term');
  const label = arg('label');
  if (!id || !label) {
    console.error('Kullanım: npm run merge -- --term 2026-2 --label "2026-2027 Bahar"');
    process.exit(1);
  }
  const rawDir = resolve('data-raw', id);
  const files = readdirSync(rawDir).filter((f) => f.endsWith('.schedule.json'));
  const courses = files.map((f) => JSON.parse(readFileSync(join(rawDir, f), 'utf8')) as Course);
  const meta = { id, label, updatedAt: new Date().toISOString().slice(0, 10) };
  const { term, warnings } = mergeCourses(courses, meta);
  warnings.forEach((w) => console.warn('⚠', w));

  const outDir = resolve('public', 'data');
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `${id}.json`), JSON.stringify(term));
  const indexPath = join(outDir, 'terms.json');
  const index: TermMeta[] = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : [];
  const next = [...index.filter((t) => t.id !== id), meta].sort((a, b) => b.id.localeCompare(a.id));
  writeFileSync(indexPath, JSON.stringify(next, null, 2) + '\n');
  console.log(`✓ ${term.courses.length} ders → public/data/${id}.json`);
}

if (process.argv[1]?.endsWith('merge-term.ts')) main();
