// Faz 3 küçük bulguları: M1, M3, M6, M8, M9, M10, M11, M12, M13.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Course, Day } from './data/schema.ts';
import { advisorText } from './export/advisor.ts';
import { gridLayout } from './export/png.ts';
import { stripHash } from './analytics.ts';
import { parseEctsDetail } from './ingest/parseEctsDetail.ts';
import { parseEctsElectiveList } from './ingest/parseEctsElectiveList.ts';
import { buildOptions } from './solver/options.ts';
import { DEFAULT_PREFS, solve } from './solver/solve.ts';
import { parseCurriculum } from './student/parseCurriculum.ts';
import { parsePrereq, unmetParts } from './student/prereq.ts';
import { buildStatus, gradeState, prereqWarning } from './student/status.ts';
import { buildSuggestions } from './student/suggestions.ts';
import { CMPE351, course, sec } from './test-data/courses.ts';

const fx = (n: string) => readFileSync(resolve(process.cwd(), 'tests/fixtures', n), 'utf8');
const doc = (h: string) => new DOMParser().parseFromString(h, 'text/html');

it('M1 — detay sayfasındaki iki ön koşul satırı parantezle birleşir', () => {
  const html = fx('ects-cmpe351-detail-2026-1.html').replace(
    '<div> Özel Koşul : CMPE 101 </div>',
    '<div> Ön Koşullar : MATH 101 veya MATH 102 </div> <div> Özel Koşul : CMPE 101 </div>',
  );
  const { detail } = parseEctsDetail(doc(html));
  const e = parsePrereq(detail.prereqText);
  expect(unmetParts(e, (c) => c === 'MATH 102')).toEqual(['CMPE 101']);
  expect(unmetParts(e, (c) => c === 'CMPE 101')).toEqual(['MATH 101 veya MATH 102']);
});

it('M3 — ders bırakma aşamasında süre dolarsa "sığmadı" değil timedOut', () => {
  const X = course('XX 101', [sec('XX 101', '01', [[0, [9]]])]);
  const Q = course('QQ 101', [sec('QQ 101', '01', [[0, [9]]])]);
  const many: Course[] = [];
  for (let i = 0; i < 12; i++) {
    const code = `RR ${100 + i}`;
    many.push(
      course(
        code,
        [0, 1, 2, 3, 4].map((d) => sec(code, `0${d + 1}`, [[d as Day, [10 + (i % 10)]]])),
      ),
    );
  }
  let t = 0;
  const spy = vi.spyOn(performance, 'now').mockImplementation(() => (t += 1));
  const cart = [
    { courseCode: 'XX 101', required: true, allowCrossLab: false },
    { courseCode: 'QQ 101', required: false, allowCrossLab: false },
    ...many.map((c) => ({ courseCode: c.code, required: false, allowCrossLab: false })),
  ];
  const r = solve({
    courses: [X, Q, ...many],
    cart,
    prefs: { ...DEFAULT_PREFS, minimizeGaps: false },
    timeBudgetMs: 40,
  });
  spy.mockRestore();
  if (r.schedules.length === 0) expect(r.timedOut).toBe(true);
  else expect(r.schedules[0]!.droppedCourses).not.toContain('XX 101');
});

it("M6 — PNG'de üst üste binen bloklar yan yana şeritlere ayrılır", () => {
  const A = course('AA 101', [sec('AA 101', '01', [[0, [9, 10]]])]);
  const B = course('BB 101', [sec('BB 101', '01', [[0, [10]]])]);
  const L = gridLayout([...buildOptions(A), ...buildOptions(B)], [A, B], []);
  const a = L.blocks.find((b) => b.label === 'AA 101.01')!;
  const b = L.blocks.find((x) => x.label === 'BB 101.01')!;
  expect([a.lanes, b.lanes]).toEqual([2, 2]);
  expect(new Set([a.lane, b.lane])).toEqual(new Set([0, 1]));
});

it('M8 — danışman metni çapraz lab onayını belirtir', () => {
  const opt = { ...buildOptions(CMPE351)[0]!, crossLab: true };
  const t = advisorText(
    { options: [opt], droppedCourses: [], conflictSlots: [], score: 0 },
    [CMPE351],
    'Bahar',
  );
  expect(t).toContain("Başka section'ın labı (hoca onayı gerekir): CMPE 351");
});

it('M9 — seçmeli liste filtre kutuları yoksa güvenli tarafta kalır (filtered)', () => {
  const html = fx('ects-elective-cmpe-fakulte.html').replace(/<form[\s\S]*?<\/form>/, '');
  expect(parseEctsElectiveList(doc(html)).filtered).toBe(true);
});

it('M10 — erken doldurulan ileri yıl seçmelisi mevcut dönemi kaydırmaz', () => {
  const t =
    '1. YIL / GÜZ\nAA 101\t5\t2025/Güz\tAA 101\tB\t\t\n4. YIL / BAHAR\nSerbest Seçmeli\t5\t2025/Güz\tBB 101\tA\t\t\n';
  expect(buildStatus(parseCurriculum(t)).lastOrdinal).toBe(2);
});

it('M11 — I ve NG notları "bilinmiyor": önerilmez', () => {
  expect(gradeState('I')).toBe('unknown');
  expect(gradeState('NG')).toBe('unknown');
  const status = buildStatus(parseCurriculum('1. YIL / GÜZ\nAA 101\t5\t2025/Güz\tAA 101\tI\t\t\n'));
  const term = {
    id: 'x',
    label: 'x',
    updatedAt: 'x',
    courses: [course('AA 101', [sec('AA 101', '01', [[0, [9]]])])],
  };
  expect(buildSuggestions(status, term).curriculum).toEqual([]);
});

it('M12 — eşdeğer dersle geçilen müfredat satırı ön koşulu karşılar', () => {
  const status = buildStatus(parseCurriculum('1. YIL / GÜZ\nMATH 101\t7\t2025/Güz\tMATH 103\tB\t\t\n'));
  expect(prereqWarning('MATH 101', status)).toBeNull();
});

it("M13 — analitiğe giden adres paylaşım hash'ini içermez", () => {
  expect(stripHash({ url: 'https://clashless.app/#p=abc', type: 'pageview' })).toEqual({
    url: 'https://clashless.app/',
    type: 'pageview',
  });
});
