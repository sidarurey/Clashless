import type { Course, CourseDetail } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { combineDifficulty, difficultyFileSchema, termLoad, workloadPercentiles } from './estimate.ts';

const detail351: CourseDetail = {
  ects: 6,
  year: 3,
  theoryHours: 3,
  practiceHours: 2,
  workloadHours: 153,
  assessment: [
    { type: 'Proje', count: 1, percent: 50 },
    { type: 'Ara Sınav', count: 1, percent: 25 },
    { type: 'Dönem Sonu Sınavı', count: 1, percent: 25 },
  ],
  prereqCodes: ['CMPE 101'],
  weeklyTopics: [],
};
const rating351 = {
  code: 'CMPE 351',
  components: [
    { type: 'Proje', score: 7, reason: 'Dönem boyu veritabanı projesi.' },
    { type: 'Ara Sınav', score: 5, reason: 'ER modeli ve SQL.' },
    { type: 'Dönem Sonu Sınavı', score: 6, reason: 'İlişkisel cebir ve normal formlar.' },
  ],
};

describe('combineDifficulty', () => {
  it('kalem puanlarını yüzdeyle ağırlıklandırır, yükü %20 katar', () => {
    const d = combineDifficulty(rating351, detail351, 0.5, { hasLab: true });
    expect(d.workloadScore).toBe(5.5);
    expect(d.overall).toBe(6.1);
    expect(d.components.map((c) => [c.type, c.percent])).toEqual([
      ['Proje', 50],
      ['Ara Sınav', 25],
      ['Dönem Sonu Sınavı', 25],
    ]);
  });

  it('etiketler: proje ağırlıklı, lab, ön koşul', () => {
    const d = combineDifficulty(rating351, detail351, 0.5, { hasLab: true });
    expect(d.tags).toEqual(['Proje ağırlıklı', "Lab'lı", 'Ön koşul: CMPE 101']);
    expect(d.tags).not.toContain('Sınav ağırlıklı');
  });

  it('sınav ağırlıklı ve yoğun etiketleri', () => {
    const detail = {
      ...detail351,
      prereqCodes: [],
      assessment: [
        { type: 'Ara Sınav', count: 1, percent: 40 },
        { type: 'Dönem Sonu Sınavı', count: 1, percent: 40 },
        { type: 'Ödev', count: 4, percent: 20 },
      ],
    };
    const d = combineDifficulty(
      { code: 'X', components: [{ type: 'Ara Sınav', score: 8, reason: 'r' }] },
      detail,
      0.8,
      { hasLab: false },
    );
    expect(d.tags).toEqual(['Sınav ağırlıklı', 'Yoğun']);
  });

  it('puanı olmayan kalem ortalamaya girmez', () => {
    const r = { code: 'CMPE 351', components: [{ type: 'Proje', score: 8, reason: 'r' }] };
    expect(combineDifficulty(r, detail351, 0, { hasLab: false }).overall).toBe(6.6);
  });

  it('puanlayıcının etiketlerini ekler (örn. devam zorunlu)', () => {
    const r = { ...rating351, tags: ['Devam zorunlu'] };
    expect(combineDifficulty(r, { ...detail351, prereqCodes: [] }, 0.5, { hasLab: false }).tags).toEqual([
      'Proje ağırlıklı',
      'Devam zorunlu',
    ]);
  });
});

describe('difficultyFileSchema', () => {
  it('10 üstü puanı reddeder', () => {
    expect(
      difficultyFileSchema.safeParse([{ code: 'A', components: [{ type: 'Proje', score: 11, reason: 'r' }] }])
        .success,
    ).toBe(false);
  });
  it('gerekçesiz puanı reddeder', () => {
    expect(
      difficultyFileSchema.safeParse([{ code: 'A', components: [{ type: 'Proje', score: 5, reason: '' }] }])
        .success,
    ).toBe(false);
  });
});

describe('workloadPercentiles', () => {
  it('ders yüküne göre 0–1 yüzdelik sıra', () => {
    const withLoad = (code: string, h: number): Course => ({
      ...course(code, []),
      detail: { ...detail351, workloadHours: h },
    });
    const p = workloadPercentiles([
      withLoad('A', 100),
      withLoad('B', 150),
      withLoad('C', 200),
      course('D', []),
    ]);
    expect([p.get('A'), p.get('B'), p.get('C'), p.get('D')]).toEqual([0, 0.5, 1, undefined]);
  });
});

describe('termLoad', () => {
  it('toplam ders yükü ve ortalama zorluk', () => {
    const a = {
      ...course('A', []),
      detail: { ...detail351, workloadHours: 153 },
      difficulty: { overall: 6, components: [], workloadScore: 5, tags: [] },
    };
    const b = { ...course('B', [sec('B', '01', [])]), detail: { ...detail351, workloadHours: 120 } };
    expect(termLoad([a, b])).toEqual({ workloadHours: 273, avgDifficulty: 6 });
    expect(termLoad([])).toEqual({ workloadHours: 0, avgDifficulty: null });
  });
});
