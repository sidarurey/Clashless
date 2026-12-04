import { z } from 'zod';

/** 0 = Pazartesi … 6 = Pazar */
export type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const FIRST_HOUR = 9;
export const LAST_HOUR = 22;

export interface Session {
  day: Day;
  /** Blok başlangıç saatleri; 9 = 09:00–09:50 */
  hours: number[];
  room: string;
  instructors: string[];
}

export interface Section {
  /** "CMPE 351.02/0201" */
  id: string;
  /** "02/0201" */
  code: string;
  /** Lab/PS ise bağlı olduğu teori şubesi ("02"), teori ise null */
  parent: string | null;
  /** Boş dizi = saatsiz (online) şube */
  sessions: Session[];
  online: boolean;
}

export interface AssessmentItem {
  type: string;
  count: number;
  percent: number;
}

export interface CourseDetail {
  ects: number;
  year: number;
  theoryHours: number;
  practiceHours: number;
  /** ECTS "Ders Yükü" (saat) */
  workloadHours: number;
  assessment: AssessmentItem[];
  /** Ön koşul ifadesindeki ders kodları */
  prereqCodes: string[];
  /** Ham ön koşul ifadesi: "( MATH 217 veya MATH 259 ) ve MATH 240" */
  prereqText?: string;
  weeklyTopics: { week: number; topic: string }[];
  /** "Gereksinimler ve Politikalar" metni (devam şartı vb.) */
  policyText?: string;
}

export interface DifficultyEstimate {
  /** 1–10, tek ondalık */
  overall: number;
  components: { type: string; score: number; reason: string; percent: number }[];
  /** 1–10, ders yükü yüzdeliğinden */
  workloadScore: number;
  tags: string[];
}

export interface Course {
  code: string;
  name: string;
  sourceUrl: string;
  prereqText?: string;
  restrictionText?: string;
  /** AKTS kredisi */
  ects?: number;
  detail?: CourseDetail;
  difficulty?: DifficultyEstimate;
  sections: Section[];
}

export interface Term {
  /** "2026-1" */
  id: string;
  /** "2026-2027 Güz" */
  label: string;
  /** ISO tarih, "2026-12-04" */
  updatedAt: string;
  /** Dönemin ilk ders günü ve son ders günü ("2027-01-25"); takvim dışa aktarımı için */
  startDate?: string;
  endDate?: string;
  courses: Course[];
  /** Seçmeli listeleri (ECTS), ad → ders kodları */
  electiveLists?: { name: string; codes: string[] }[];
}

const daySchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);

const sessionSchema = z.object({
  day: daySchema,
  hours: z.array(z.number().int().min(FIRST_HOUR).max(LAST_HOUR)).min(1),
  room: z.string(),
  instructors: z.array(z.string()),
});

const sectionSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  parent: z.string().nullable(),
  sessions: z.array(sessionSchema),
  online: z.boolean(),
});

const courseSchema = z
  .object({
    code: z.string().min(1),
    name: z.string(),
    sourceUrl: z.string(),
    prereqText: z.string().optional(),
    restrictionText: z.string().optional(),
    ects: z.number().positive().optional(),
    detail: z
      .object({
        ects: z.number().min(0),
        year: z.number().int().min(0).max(6),
        theoryHours: z.number().min(0),
        practiceHours: z.number().min(0),
        workloadHours: z.number().min(0),
        assessment: z.array(
          z.object({ type: z.string(), count: z.number().min(0), percent: z.number().min(0).max(100) }),
        ),
        prereqCodes: z.array(z.string()),
        prereqText: z.string().optional(),
        weeklyTopics: z.array(z.object({ week: z.number().int(), topic: z.string() })),
        policyText: z.string().optional(),
      })
      .optional(),
    difficulty: z
      .object({
        overall: z.number().min(1).max(10),
        components: z.array(
          z.object({
            type: z.string(),
            score: z.number().min(1).max(10),
            reason: z.string(),
            percent: z.number(),
          }),
        ),
        workloadScore: z.number().min(1).max(10),
        tags: z.array(z.string()),
      })
      .optional(),
    sections: z.array(sectionSchema),
  })
  .superRefine((course, ctx) => {
    const codes = new Set(course.sections.map((s) => s.code));
    for (const s of course.sections) {
      if (s.parent !== null && !codes.has(s.parent)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${course.code}: ${s.code} section'ının teori section'ı ${s.parent} bulunamadı`,
        });
      }
    }
  });

export const termSchema: z.ZodType<Term> = z.object({
  id: z.string().min(1),
  label: z.string(),
  updatedAt: z.string(),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  endDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  courses: z.array(courseSchema),
  electiveLists: z.array(z.object({ name: z.string(), codes: z.array(z.string()) })).optional(),
});

/** Geçersiz veride, ilk sorunu açıklayan bir Error fırlatır. */
export function parseTerm(json: unknown): Term {
  const result = termSchema.safeParse(json);
  if (!result.success) {
    const issue = result.error.issues[0];
    const where = issue && issue.path.length ? ` (${issue.path.join('.')})` : '';
    throw new Error(`Geçersiz dönem verisi: ${issue?.message ?? 'bilinmeyen hata'}${where}`);
  }
  return result.data;
}
