import { diffTerms } from '../src/data/termDiff.ts';
import { termLabelFromId } from '../src/data/termLabel.ts';
import {
  difficultyTemplate,
  mergeSummaryMarkdown,
  oldExports,
  sectionKindCandidates,
  stripExportVersion,
  unparsedPrereqs,
} from './merge-report.ts';
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { ElectiveListPage } from '../src/ingest/parseEctsElectiveList.ts';
import { parsePrereq } from '../src/student/prereq.ts';
import { sectionKind, type SectionKind } from '../src/data/schema.ts';
import { parseTerm, type Course, type CourseDetail, type Term } from '../src/data/schema.ts';
import {
  combineDifficulty,
  difficultyFileSchema,
  workloadPercentiles,
  type CourseRating,
} from '../src/difficulty/estimate.ts';

export interface TermMeta {
  id: string;
  label: string;
  updatedAt: string;
  startDate?: string;
  endDate?: string;
  /** Ders yapılmayan günler (takvimde atlanır) */
  holidays?: string[];
  /** Ders kaydı tarihleri */
  registration?: { start: string; end: string };
  /** Dönem kimliği yıl içermiyorsa (örnek dönem) detay ve seçmeli dosyalarının akademik yılı */
  academicYear?: number;
}

/** Ders JSON'larını tek dönem dosyasında birleştirir; geçersiz veride Error fırlatır. */
export interface DetailFile {
  code: string;
  academicYear: number;
  detail: CourseDetail;
}

export function mergeCourses(
  courses: (Course & { termId?: string })[],
  meta: TermMeta,
  details?: DetailFile[],
  ratings?: CourseRating[],
  electivePages?: ElectiveListPage[],
  /** data-raw/<dönem>/section-kinds.json: { "PHYS 101.01/0101": "lab" } — ECTS lab/PS ayırmadığı için elle */
  sectionKinds?: Record<string, string>,
): { term: Term; warnings: string[] } {
  const warnings: string[] = [];
  const byCode = new Map<string, Course>();
  for (const raw of courses) {
    const { termId, ...c } = raw;
    if (termId === undefined)
      warnings.push(`${c.code}: dosyada dönem kimliği yok (eski dışa aktarım olabilir); yeniden dışa aktar.`);
    if (termId !== undefined && termId !== meta.id)
      throw new Error(`${c.code}: dosya ${termId} dönemine ait, beklenen ${meta.id}`);
    if (byCode.has(c.code)) warnings.push(`${c.code} iki kez geldi; sonuncusu kullanıldı.`);
    byCode.set(c.code, c);
  }
  for (const c of byCode.values()) {
    // Section türü (hoca önerisi): eski dosyalarda yoksa yaz.
    c.sections = c.sections.map((sec) => ({ ...sec, kind: sectionKind(sec) }));
  }
  if (sectionKinds) {
    const byId = new Map([...byCode.values()].flatMap((c) => c.sections.map((s) => [s.id, s] as const)));
    const valid = ['lab', 'ps', 'uygulama', 'teori'];
    for (const [id, kind] of Object.entries(sectionKinds)) {
      const sec = byId.get(id);
      if (!sec) warnings.push(`section-kinds: ${id} bu dönemde yok.`);
      else if (!valid.includes(kind))
        warnings.push(`section-kinds: ${id} için geçersiz tür "${kind}" (lab, ps, uygulama, teori olmalı).`);
      else sec.kind = kind as SectionKind;
    }
  }
  if (details) {
    const year = meta.academicYear ?? Number(meta.id.split('-')[0]);
    const detailByCode = new Map<string, CourseDetail>();
    for (const d of details) {
      if (d.academicYear !== year)
        throw new Error(`${d.code}: detay dosyası ${d.academicYear} akademik yılına ait, beklenen ${year}`);
      detailByCode.set(d.code, d.detail);
    }
    for (const c of byCode.values()) {
      const d = detailByCode.get(c.code);
      if (d) c.detail = d;
      else warnings.push(`${c.code}: detay sayfası yok (zorluk ve ön koşul bilgisi eksik kalacak).`);
    }
  }
  if (ratings) {
    const pct = workloadPercentiles([...byCode.values()]);
    for (const r of ratings) {
      const c = byCode.get(r.code);
      if (!c) {
        warnings.push(`${r.code}: zorluk puanı var ama ders bu dönemde yok.`);
        continue;
      }
      if (!c.detail) {
        warnings.push(`${r.code}: zorluk puanı var ama detay sayfası yok; puan atlandı.`);
        continue;
      }
      c.difficulty = combineDifficulty(r, c.detail, pct.get(c.code) ?? 0.5, {
        hasLab: c.sections.some((s) => s.parent !== null),
      });
      const types = new Set(c.detail.assessment.map((a) => a.type));
      const covered = c.detail.assessment
        .filter((a) => r.components.some((x) => x.type === a.type))
        .reduce((sum, a) => sum + a.percent, 0);
      const unmatched = r.components.filter((x) => !types.has(x.type)).map((x) => x.type);
      if (c.detail.assessment.length && covered < 90)
        warnings.push(
          `${r.code}: zorluk puanı notun yalnızca %${covered}'sini kapsıyor` +
            (unmatched.length ? ` (eşleşmeyen kalem: ${unmatched.join(', ')}).` : '.'),
        );
    }
  }
  // Ön koşullar (hoca önerisi): bir kez burada çözümlenir; sorun varsa yayından önce görülür.
  for (const c of byCode.values()) {
    const text = c.prereqText ?? c.detail?.prereqText;
    if (!text) continue;
    const expr = parsePrereq(text);
    if (expr) c.prereq = expr;
    else warnings.push(`${c.code}: ön koşul metni ders kodu içermiyor, olduğu gibi gösterilecek: "${text}"`);
  }
  const sorted = [...byCode.values()].sort((a, b) => a.code.localeCompare(b.code, 'tr'));
  const difficultyInfo =
    ratings && ratings.length
      ? {
          method:
            'Ders müfredatından tahmin: haftalık konular, değerlendirme dağılımı, ön koşullar ve ders yükü okunarak kalem başına 1–10 puan; genel puan = 0,8 × not ağırlıklı ortalama + 0,2 × ders yükü.',
          by: 'Clashless (yapay zekâ desteğiyle, proje sahibi tarafından gözden geçirildi). Hoca ya da section değerlendirmesi değildir.',
          date: meta.updatedAt,
        }
      : undefined;
  let electiveLists: Term['electiveLists'];
  if (electivePages?.length) {
    const year = meta.academicYear ?? Number(meta.id.split('-')[0]);
    const byName = new Map<string, ElectiveListPage[]>();
    for (const p of electivePages) {
      if (p.academicYear !== year)
        throw new Error(`${p.name}: liste ${p.academicYear} akademik yılına ait, beklenen ${year}`);
      byName.set(p.name, [...(byName.get(p.name) ?? []), p]);
    }
    electiveLists = [...byName.entries()]
      .map(([name, pages]) => {
        const have = new Set(pages.map((p) => p.page));
        const count = Math.max(...pages.map((p) => p.pageCount));
        const missing = Array.from({ length: count }, (_, i) => i + 1).filter((n) => !have.has(n));
        if (missing.length)
          warnings.push(`${name}: ${count} sayfadan ${have.size} tanesi var (eksik: ${missing.join(', ')}).`);
        const codes = [...new Set(pages.flatMap((p) => p.codes))].sort((a, b) => a.localeCompare(b, 'tr'));
        const total = Math.max(0, ...pages.map((p) => p.total ?? 0));
        if (total && total !== codes.length)
          warnings.push(`${name}: sayfada ${total} ders yazıyor, dosyalarda ${codes.length} ders var.`);
        return { name, codes };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  }
  const term = parseTerm({
    ...meta,
    ...(difficultyInfo ? { difficultyInfo } : {}),
    courses: sorted,
    ...(electiveLists ? { electiveLists } : {}),
  });
  return { term, warnings };
}

const DAYS = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`;

/**
 * Veri tutarlılığı: aynı saatte aynı derslikte farklı dersler ve aynı saatte iki farklı derslikte aynı hoca.
 * Çapraz listelenen dersler (aynı ders iki kodla) bilinçli olabilir; uyarıdır, durdurmaz. Her çakışma bir kez yazılır.
 */
export function consistencyWarnings(term: Term): string[] {
  const room = new Map<string, Set<string>>();
  const who = new Map<string, Map<string, string>>(); // hoca|gün|saat → section → derslik
  for (const c of term.courses)
    for (const s of c.sections)
      for (const x of s.sessions)
        for (const h of x.hours) {
          if (x.room && !/online/i.test(x.room)) {
            const k = `${x.room}|${x.day}|${h}`;
            room.set(k, (room.get(k) ?? new Set()).add(s.id));
          }
          for (const p of x.instructors) {
            const k = `${p}|${x.day}|${h}`;
            const m = who.get(k) ?? new Map<string, string>();
            m.set(s.id, x.room);
            who.set(k, m);
          }
        }
  const out: string[] = [];
  const seen = new Set<string>();
  for (const [k, ids] of room) {
    if (ids.size < 2) continue;
    const [r, d, h] = k.split('|');
    const list = [...ids].sort().join(', ');
    if (seen.has(`r|${r}|${list}`)) continue;
    seen.add(`r|${r}|${list}`);
    out.push(`Derslik: ${r} ${DAYS[Number(d)]} ${hh(Number(h))} — ${list} (çapraz liste olabilir)`);
  }
  for (const [k, m] of who) {
    if (new Set(m.values()).size < 2) continue; // aynı derslikte (çapraz liste) sorun değil
    const [p, d, h] = k.split('|');
    const list = [...m.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([id, r]) => `${id} (${r})`)
      .join(', ');
    if (seen.has(`h|${p}|${list}`)) continue;
    seen.add(`h|${p}|${list}`);
    out.push(`Hoca: ${p} ${DAYS[Number(d)]} ${hh(Number(h))} iki yerde — ${list}`);
  }
  return out;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Komut satırı seçeneklerinden dönem bilgisi; tarih biçimi yanlışsa açık hata verir. */
export function metaFromArgs(
  id: string,
  label: string,
  get: (name: string) => string | undefined,
  now: Date,
): TermMeta {
  const pad = (n: number) => String(n).padStart(2, '0');
  const dates = (name: string, n?: number) => {
    const raw = get(name);
    if (!raw) return undefined;
    const list = raw.split(',').map((x) => x.trim());
    if (list.some((d) => !ISO.test(d)) || (n !== undefined && list.length !== n))
      throw new Error(
        `--${name}: tarih biçimi YYYY-AA-GG olmalı${n ? `, ${n} tarih virgülle` : ''} ("${raw}")`,
      );
    return list;
  };
  const start = dates('start', 1)?.[0];
  const end = dates('end', 1)?.[0];
  const holidays = dates('holidays');
  const kayit = dates('kayit', 2);
  const kayitSaat = get('kayit-saat');
  const ekleBirak = dates('ekle-birak', 2);
  if (kayitSaat !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(kayitSaat))
    throw new Error(`--kayit-saat: saat biçimi SS:DD olmalı ("${kayitSaat}")`);
  if (kayitSaat && !kayit) throw new Error('--kayit-saat yalnız --kayit ile birlikte verilir');
  return {
    id,
    label,
    updatedAt: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`, // yerel tarih
    ...(start ? { startDate: start } : {}),
    ...(end ? { endDate: end } : {}),
    ...(holidays ? { holidays } : {}),
    ...(kayit
      ? { registration: { start: kayit[0]!, end: kayit[1]!, ...(kayitSaat ? { startTime: kayitSaat } : {}) } }
      : {}),
    ...(ekleBirak ? { addDrop: { start: ekleBirak[0]!, end: ekleBirak[1]! } } : {}),
  };
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? undefined : process.argv[i + 1];
}

function main() {
  const id = arg('term');
  // G-145: --label verilmezse dönem kimliğinden ("2026-2" → "2026-2027 Bahar")
  const label = arg('label') ?? (id ? termLabelFromId(id) : null);
  if (!id || !label) {
    console.error(
      'Kullanım: npm run merge -- --term 2026-2 [--label "2026-2027 Bahar"] [--start 2027-01-25 --end 2027-04-22] [--holidays 2027-03-10,2027-03-11] [--kayit 2027-01-18,2027-01-22 --kayit-saat 10:00] [--ekle-birak 2027-01-25,2027-01-29] [--dry-run]',
    );
    process.exit(1);
  }
  const rawDir = resolve('data-raw', id);
  if (!existsSync(rawDir)) {
    console.error(`data-raw/${id} klasörü yok. Önce yer imiyle dışa aktarılan dosyaları oraya koy.`);
    process.exit(1);
  }
  // G-127: yer imi dosyaları sürümlü; eskiler uyarılır, sürüm alanı çıktıya girmez.
  const exported = readdirSync(rawDir)
    .filter((f) => /\.(schedule|detail|elective)\.json$/.test(f))
    .map((name) => ({
      name,
      data: JSON.parse(readFileSync(join(rawDir, name), 'utf8')) as { exportVersion?: number },
    }));
  const old = oldExports(exported);
  if (old.length)
    console.warn(
      `⚠ ${old.length} dosya eski yer imi sürümüyle aktarılmış; yer imini güncelleyip yeniden aktar: ${old.slice(0, 10).join(', ')}`,
    );
  const read = (suffix: string) =>
    exported.filter((f) => f.name.endsWith(suffix)).map((f) => stripExportVersion(f.data));
  const courses = read('.schedule.json') as unknown as Course[];
  const details = read('.detail.json') as unknown as DetailFile[];
  const meta = metaFromArgs(id, label, arg, new Date());
  const ratingsPath = join(rawDir, 'difficulty.json');
  const ratings = existsSync(ratingsPath)
    ? difficultyFileSchema.parse(JSON.parse(readFileSync(ratingsPath, 'utf8')))
    : undefined;
  const electivePages = read('.elective.json') as unknown as ElectiveListPage[];
  const kindsPath = join(rawDir, 'section-kinds.json');
  const sectionKinds = existsSync(kindsPath)
    ? (JSON.parse(readFileSync(kindsPath, 'utf8')) as Record<string, string>)
    : undefined;
  const merged = mergeCourses(courses, meta, details, ratings, electivePages, sectionKinds);
  const warnings = merged.warnings;
  // Bölüm müfredatları ("Bölümünü seç"): data-raw/<dönem>/programs.json — şema Term['programs'].
  const programsPath = join(rawDir, 'programs.json');
  const term = existsSync(programsPath)
    ? parseTerm({ ...merged.term, programs: JSON.parse(readFileSync(programsPath, 'utf8')) })
    : merged.term;
  warnings.forEach((w) => console.warn('⚠', w));
  const checks = consistencyWarnings(term);
  checks.slice(0, 30).forEach((w) => console.warn('⚠ tutarlılık:', w));
  if (checks.length > 30) console.warn(`⚠ tutarlılık: ${checks.length - 30} uyarı daha`);

  const outDir = resolve('public', 'data');
  mkdirSync(outDir, { recursive: true });
  // K-053: önceki dosyaya göre dönem farkı raporu
  const oldPath = join(outDir, `${id}.json`);
  if (existsSync(oldPath)) {
    const d = diffTerms(parseTerm(JSON.parse(readFileSync(oldPath, 'utf8'))), term);
    console.log(
      `Dönem farkı: ${d.added.length} eklenen, ${d.removed.length} silinen, ${d.changed.length} saati değişen section`,
    );
    for (const [label, ids] of [
      ['+ eklenen', d.added],
      ['- silinen', d.removed],
      ['~ saati değişen', d.changed],
    ] as const)
      if (ids.length) console.log(`  ${label}: ${ids.slice(0, 40).join(', ')}${ids.length > 40 ? ' …' : ''}`);
  }
  // G-132: tanınmayan ön koşullar
  const bad = unparsedPrereqs(term);
  if (bad.length)
    console.warn(
      `⚠ tanınmayan ön koşul: ${bad.length} ders (${bad
        .slice(0, 10)
        .map((b) => b.code)
        .join(', ')})`,
    );
  // G-131: Markdown özet; G-141: puansız derslerin zorluk şablonu (data-raw içinde, repo dışı)
  writeFileSync(join(rawDir, 'merge-ozet.md'), mergeSummaryMarkdown(term, [...warnings, ...checks]));
  const todo = difficultyTemplate(term);
  if (todo.length) writeFileSync(join(rawDir, 'difficulty.todo.json'), JSON.stringify(todo, null, 2) + '\n');
  // G-130: türü belli olmayan alt section'lar için section-kinds şablonu
  const kinds = sectionKindCandidates(term);
  if (Object.keys(kinds).length)
    writeFileSync(join(rawDir, 'section-kinds.todo.json'), JSON.stringify(kinds, null, 2) + '\n');
  // G-143: --dry-run public/data'ya yazmaz
  if (process.argv.includes('--dry-run')) {
    console.log(
      `(deneme) ${term.courses.length} ders hazır; public/data değişmedi. Özet: data-raw/${id}/merge-ozet.md`,
    );
    return;
  }
  writeFileSync(join(outDir, `${id}.json`), JSON.stringify(term));
  const indexPath = join(outDir, 'terms.json');
  const index: TermMeta[] = existsSync(indexPath) ? JSON.parse(readFileSync(indexPath, 'utf8')) : [];
  // Gerçek dönem gelince örnek dönem listeden çıkar (dosyası kalır ama listede olmadığı için örnek linkleri açılmaz).
  const next = [...index.filter((t) => t.id !== id && t.id !== 'demo'), meta].sort((a, b) =>
    b.id.localeCompare(a.id),
  );
  writeFileSync(indexPath, JSON.stringify(next, null, 2) + '\n');
  console.log(`✓ ${term.courses.length} ders → public/data/${id}.json`);
}

if (process.argv[1]?.endsWith('merge-term.ts')) main();
