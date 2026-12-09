import { z } from 'zod';

/** 0 = Pazartesi … 6 = Pazar */
export type Day = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export const FIRST_HOUR = 9;
export const LAST_HOUR = 22;

export interface Session {
  day: Day;
  /** Blok başlangıç saatleri; 9 = 09:00–10:00 */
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
  /** Section türü. ECTS lab ile PS'i ayırmıyor: belli değilse "uygulama". Eski veride yoksa sectionKind() çıkarır. */
  kind?: SectionKind;
}

export type SectionKind = 'teori' | 'lab' | 'ps' | 'uygulama';

/** Section türü; alanı olmayan eski veride üst section'a göre çıkarılır. */
export function sectionKind(s: { parent: string | null; kind?: SectionKind }): SectionKind {
  return s.kind ?? (s.parent === null ? 'teori' : 'uygulama');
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

export type PrereqExpr =
  | { type: 'course'; code: string }
  | { type: 'other'; text: string }
  | { type: 'and'; items: PrereqExpr[] }
  | { type: 'or'; items: PrereqExpr[] };

export interface DifficultyEstimate {
  /** Puanın kaynağı: müfredattan tahmin (öğrenci görüşü değil, hoca değerlendirmesi değil) ya da örnek dönemin uydurma puanı. */
  source?: 'mufredat-tahmini' | 'ornek';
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
  /** Ön koşul ifadesi, veri hazırlanırken bir kez çözümlenmiş hali */
  prereq?: PrereqExpr;
  detail?: CourseDetail;
  difficulty?: DifficultyEstimate;
  sections: Section[];
}

/** Bölüm müfredatı (ECTS program sayfasından): yıl/dönem başına dersler ve seçmeli boşluklar. */
export interface Program {
  /** "cmpe" */
  id: string;
  /** "Bilgisayar Mühendisliği" */
  name: string;
  faculty?: string;
  semesters: { year: number; semester: 'GÜZ' | 'BAHAR'; items: { item: string; credits: number }[] }[];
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
  /** Zorluk puanlarının nasıl ve kim tarafından üretildiği */
  difficultyInfo?: { method: string; by: string; date: string };
  courses: Course[];
  /** Seçmeli listeleri (ECTS), ad → ders kodları */
  electiveLists?: { name: string; codes: string[] }[];
  /** Örnek dönem: ders saatleri ve puanlar uydurmadır; gerçek veri gelene kadar siteyi denemek için. */
  demo?: boolean;
  /** Resmi tatiller ve ders yapılmayan günler ("2027-03-10"); takvim dışa aktarımında atlanır. */
  holidays?: string[];
  /** Bölüm müfredatları: ders durumunu yapıştırmayan öğrenci bölümünü seçip öneri alır. */
  programs?: Program[];
  /** Ders kaydı tarihleri (akademik takvim): geri sayım ve kayıt günü modu için */
  registration?: {
    start: string;
    end: string;
    /** İlk gün açılış saati, "10:00" (isteğe bağlı) */ startTime?: string;
  };
  /** G-016: ekle-bırak haftası (akademik takvim) */
  addDrop?: { start: string; end: string };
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
  kind: z.enum(['teori', 'lab', 'ps', 'uygulama']).optional(),
});

const prereqSchema: z.ZodType<PrereqExpr> = z.lazy(() =>
  z.union([
    z.object({ type: z.literal('course'), code: z.string() }),
    z.object({ type: z.literal('other'), text: z.string() }),
    z.object({ type: z.literal('and'), items: z.array(prereqSchema) }),
    z.object({ type: z.literal('or'), items: z.array(prereqSchema) }),
  ]),
);

const courseSchema = z
  .object({
    code: z.string().min(1),
    name: z.string(),
    sourceUrl: z.string(),
    prereqText: z.string().optional(),
    restrictionText: z.string().optional(),
    ects: z.number().positive().optional(),
    prereq: prereqSchema.optional(),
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
        source: z.enum(['mufredat-tahmini', 'ornek']).optional(),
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
  difficultyInfo: z.object({ method: z.string(), by: z.string(), date: z.string() }).optional(),
  courses: z.array(courseSchema),
  electiveLists: z.array(z.object({ name: z.string(), codes: z.array(z.string()) })).optional(),
  demo: z.boolean().optional(),
  holidays: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
  registration: z
    .object({
      start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      startTime: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
        .optional(),
    })
    .optional(),
  addDrop: z
    .object({
      start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      end: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    })
    .optional(),
  programs: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        faculty: z.string().optional(),
        semesters: z.array(
          z.object({
            year: z.number().int().min(1).max(6),
            semester: z.enum(['GÜZ', 'BAHAR']),
            items: z.array(z.object({ item: z.string().min(1), credits: z.number().min(0) })),
          }),
        ),
      }),
    )
    .optional(),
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
