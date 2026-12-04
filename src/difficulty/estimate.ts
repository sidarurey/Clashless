import { z } from 'zod';
import type { Course, CourseDetail, DifficultyEstimate } from '../data/schema.ts';

export type { DifficultyEstimate } from '../data/schema.ts';

/** data-raw/<dönem>/difficulty.json — Claude müfredatı okuyarak yazar (spec §7). */
export const difficultyFileSchema = z.array(
  z.object({
    code: z.string().min(1),
    components: z.array(
      z.object({ type: z.string().min(1), score: z.number().min(1).max(10), reason: z.string().min(1) }),
    ),
    tags: z.array(z.string()).optional(),
  }),
);
export type CourseRating = z.infer<typeof difficultyFileSchema>[number];

const EXAM_TYPES = ['Ara Sınav', 'Dönem Sonu Sınavı', 'Final', 'Quiz', 'Kısa Sınav'];
const round1 = (x: number) => Math.round(x * 10) / 10;

export function combineDifficulty(
  rating: CourseRating,
  detail: CourseDetail,
  workloadPercentile: number,
  opts: { hasLab: boolean },
): DifficultyEstimate {
  const percentOf = new Map(detail.assessment.map((a) => [a.type, a.percent]));
  const components = rating.components
    .filter((c) => percentOf.has(c.type))
    .map((c) => ({ ...c, percent: percentOf.get(c.type)! }));
  const weightSum = components.reduce((s, c) => s + c.percent, 0);
  // Değerlendirmeyle eşleşen kalem yoksa puanların düz ortalaması kullanılır.
  const base =
    weightSum > 0
      ? components.reduce((s, c) => s + c.score * c.percent, 0) / weightSum
      : rating.components.reduce((s, c) => s + c.score, 0) / Math.max(1, rating.components.length);
  const workloadScore = round1(1 + 9 * workloadPercentile);
  const overall = round1(0.8 * base + 0.2 * workloadScore);

  const sum = (types: string[]) =>
    detail.assessment
      .filter((a) => types.some((t) => a.type.startsWith(t)))
      .reduce((s, a) => s + a.percent, 0);
  const tags: string[] = [];
  if (sum(['Proje']) >= 40) tags.push('Proje ağırlıklı');
  if (sum(EXAM_TYPES) >= 70) tags.push('Sınav ağırlıklı');
  if (opts.hasLab) tags.push("Lab'lı");
  if (workloadPercentile >= 0.75) tags.push('Yoğun');
  if (detail.prereqCodes.length) tags.push(`Ön koşul: ${detail.prereqCodes.join(', ')}`);
  for (const t of rating.tags ?? []) if (!tags.includes(t)) tags.push(t);

  return {
    source: 'mufredat-tahmini',
    overall,
    components: components.length ? components : rating.components.map((c) => ({ ...c, percent: 0 })),
    workloadScore,
    tags,
  };
}

/** Detayı olan derslerin, dönem içindeki ders yükü yüzdelik sırası (0 = en hafif, 1 = en yoğun). */
export function workloadPercentiles(courses: Course[]): Map<string, number> {
  const withLoad = courses
    .filter((c) => c.detail)
    .sort((a, b) => a.detail!.workloadHours - b.detail!.workloadHours);
  const n = withLoad.length;
  // Eşit yüklere aynı (ortalama) sıra verilir; sonuç giriş sırasından bağımsızdır.
  const out = new Map<string, number>();
  for (let i = 0; i < n; ) {
    let j = i;
    while (j + 1 < n && withLoad[j + 1]!.detail!.workloadHours === withLoad[i]!.detail!.workloadHours) j++;
    const rank = (i + j) / 2;
    for (let k = i; k <= j; k++) out.set(withLoad[k]!.code, n > 1 ? rank / (n - 1) : 0.5);
    i = j + 1;
  }
  return out;
}

export function termLoad(courses: Course[]): { workloadHours: number; avgDifficulty: number | null } {
  const workloadHours = courses.reduce((s, c) => s + (c.detail?.workloadHours ?? 0), 0);
  const rated = courses.filter((c) => c.difficulty);
  const avgDifficulty = rated.length
    ? round1(rated.reduce((s, c) => s + c.difficulty!.overall, 0) / rated.length)
    : null;
  return { workloadHours, avgDifficulty };
}
