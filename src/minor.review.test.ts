// Faz 2 incelemesi küçük bulguları (M1, M5, M6a, M10, M11) regresyon testleri.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Course, Day } from './data/schema.ts';
import { parseEctsSchedulePage } from './ingest/parseEctsSchedule.ts';
import { DEFAULT_PREFS, solve, type CartItem } from './solver/solve.ts';
import { parseCurriculum } from './student/parseCurriculum.ts';
import { buildStatus } from './student/status.ts';
import { buildSuggestions } from './student/suggestions.ts';
import { course, sec } from './test-data/courses.ts';

const item = (courseCode: string, required = true): CartItem => ({
  courseCode,
  required,
  allowCrossLab: false,
});

describe('M1 — süre dolunca "sığmadı" denmez', () => {
  it('tam sepet aranırken süre biterse isteğe bağlı ders bırakılmaz, timedOut bildirilir', () => {
    const courses: Course[] = [];
    for (let i = 0; i < 12; i++) {
      const code = `R ${100 + i}`;
      courses.push(
        course(
          code,
          [0, 1, 2, 3, 4].map((d) => sec(code, `0${d + 1}`, [[d as Day, [9 + i]]])),
        ),
      );
    }
    const cart = courses.map((c, i) => item(c.code, i < 11));
    const r = solve({ courses, cart, prefs: DEFAULT_PREFS, timeBudgetMs: 0 });
    expect(r.timedOut).toBe(true);
    expect(r.schedules.every((s) => s.droppedCourses.length === 0)).toBe(true);
  });
});

describe('M5 — mevcut dönem tahmini', () => {
  const text =
    '1. YIL / GÜZ\nAA 101\t5\t2025/Güz\tAA 101\tB\t\t\n1. YIL / BAHAR\nAA 102\t5\t2025/Bahar\tAA 102\tC\t\t\n2. YIL / GÜZ\nAA 201\t5\t\t\t\t\t\n2. YIL / BAHAR\nAA 202\t5\t\t\t\t\t\n';
  it('son notlu dönemden sonraki dönemin derslerini önerir, daha ilerisini değil', () => {
    const status = buildStatus(parseCurriculum(text));
    const term = {
      id: '2026-1',
      label: 'x',
      updatedAt: 'x',
      courses: ['AA 201', 'AA 202'].map((c) => course(c, [sec(c, '01', [[0, [9]]])])),
    };
    expect(buildSuggestions(status, term).curriculum).toEqual(['AA 201']);
  });
});

describe('M6a — eşdeğer dersle karşılanan zorunlu satır önerilmez', () => {
  it('satırın kendi kodu alınmamış ama takenCode geçilmişse önerme', () => {
    const status = buildStatus(parseCurriculum('1. YIL / GÜZ\nAA 101\t5\t2025/Güz\tAA 109\tB\t\t\n'));
    const term = {
      id: '2026-1',
      label: 'x',
      updatedAt: 'x',
      courses: [course('AA 101', [sec('AA 101', '01', [[0, [9]]])])],
    };
    expect(buildSuggestions(status, term).curriculum).toEqual([]);
  });
});

describe('M10 — filtre kontrolü yoksa güvenli tarafta kal', () => {
  it('section filtresi kutusu bulunamazsa allSections false', () => {
    const html = readFileSync(
      resolve(process.cwd(), 'tests/fixtures/ects-cmpe351-2026-1.html'),
      'utf8',
    ).replace(/<input id="selectedcoursecode-control"[^>]*>/, '');
    const r = parseEctsSchedulePage(new DOMParser().parseFromString(html, 'text/html'), 'https://x');
    expect(r.allSections).toBe(false);
  });
});
