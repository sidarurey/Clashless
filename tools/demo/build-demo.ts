// Örnek dönem: gerçek veri gelene kadar siteyi denemek (ve göstermek) için uydurma ders saatleri.
// Gerçek ECTS'ten hiçbir şey alınmaz; ders adları, saatler, hocalar ve puanlar örnektir.
// Çalıştır: npm run demo  → public/data/demo.json (+ gerçek dönem yoksa terms.json)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Course, CourseDetail, Day, Section, Term } from '../../src/data/schema.ts';
import type { CourseRating } from '../../src/difficulty/estimate.ts';
import { mergeCourses, type DetailFile } from '../merge-term.ts';
import { SAMPLE_CURRICULUM } from '../../src/demo/sampleCurriculum.ts';
import { parseCurriculum } from '../../src/student/parseCurriculum.ts';

export const DEMO_ID = 'demo';
const YEAR = 2026;

type Slot = [day: Day, start: number, len: number];
interface Spec {
  code: string;
  name: string;
  ects: number;
  /** teori section'ları: kod → oturumlar */
  theory: Record<string, Slot[]>;
  /** lab/PS: "01/0101" → oturum */
  subs?: Record<string, Slot>;
  subKind?: 'lab' | 'ps';
  prereq?: string;
  /** [ara sınav, final, proje/ödev] puanları; 0 = kalem yok */
  scores: [number, number, number];
  workload: number;
  tags?: string[];
  online?: string[];
}

const HOCA = [
  'Dr. Ayşe Örnek',
  'Dr. Mert Deneme',
  'Öğr. Gör. Selin Taslak',
  'Dr. Can Misal',
  'Öğr. Gör. Deniz Prova',
  'Dr. Ece Numune',
];

const SPECS: Spec[] = [
  // 2. yıl Bahar zorunluları (örnek öğrencinin müfredatı)
  {
    code: 'CMPE 212',
    name: 'Nesne Yönelimli Programlama',
    ects: 6,
    theory: { '01': [[0, 9, 3]], '02': [[2, 13, 3]] },
    subs: { '01/0101': [3, 9, 2], '01/0102': [4, 14, 2], '02/0201': [3, 16, 2] },
    subKind: 'lab',
    prereq: 'CMPE 211',
    scores: [6, 6, 7],
    workload: 160,
  },
  {
    code: 'CMPE 232',
    name: 'Bilgisayar Organizasyonu',
    ects: 6,
    theory: { '01': [[1, 9, 3]], '02': [[3, 13, 3]] },
    subs: { '01/0101': [2, 9, 2], '02/0201': [4, 9, 2] },
    subKind: 'lab',
    prereq: 'CMPE 100',
    scores: [7, 7, 6],
    workload: 165,
  },
  {
    code: 'MATH 202',
    name: 'Olasılık ve İstatistik',
    ects: 7,
    theory: { '01': [[0, 13, 3]], '02': [[2, 9, 3]] },
    subs: { '01/0101': [4, 11, 1], '02/0201': [1, 16, 1] },
    subKind: 'ps',
    prereq: 'MATH 102',
    scores: [7, 8, 0],
    workload: 175,
  },
  {
    code: 'ENG 202',
    name: 'Akademik Yazma II',
    ects: 4,
    theory: { '01': [[1, 13, 2]], '02': [[4, 10, 2]], '03': [[3, 11, 2]] },
    scores: [3, 4, 4],
    workload: 100,
    tags: ['Devam zorunlu'],
  },
  // Alttan / tekrar
  {
    code: 'MATH 102',
    name: 'Calculus II',
    ects: 7,
    theory: { '01': [[0, 10, 3]], '02': [[3, 14, 3]] },
    subs: { '01/0101': [2, 16, 1], '02/0201': [4, 13, 1] },
    subKind: 'ps',
    prereq: 'MATH 101',
    scores: [7, 8, 0],
    workload: 180,
  },
  {
    code: 'PHYS 102',
    name: 'Fizik II',
    ects: 6,
    theory: { '01': [[2, 10, 3]], '02': [[1, 14, 3]] },
    subs: { '01/0101': [3, 13, 2], '02/0201': [0, 16, 2] },
    subKind: 'lab',
    prereq: 'PHYS 101',
    scores: [6, 7, 5],
    workload: 150,
  },
  // CMPE Fakülte Listesi seçmelileri
  {
    code: 'CMPE 341',
    name: 'Web Programlama',
    ects: 6,
    theory: { '01': [[4, 13, 3]] },
    scores: [3, 0, 5],
    workload: 130,
    tags: ['Proje ağırlıklı'],
  },
  {
    code: 'CMPE 352',
    name: 'Mobil Uygulama Geliştirme',
    ects: 6,
    theory: { '01': [[1, 16, 3]] },
    scores: [4, 4, 6],
    workload: 140,
  },
  {
    code: 'CMPE 361',
    name: 'Oyun Programlamaya Giriş',
    ects: 6,
    theory: { '01': [[0, 13, 3]], '02': [[3, 17, 3]] },
    scores: [5, 5, 6],
    workload: 150,
  },
  {
    code: 'CMPE 374',
    name: 'Veri Bilimine Giriş',
    ects: 6,
    theory: { '01': [[2, 9, 3]] },
    prereq: 'MATH 202 veya MATH 201',
    scores: [6, 7, 6],
    workload: 160,
  },
  {
    code: 'CMPE 415',
    name: 'Makine Öğrenmesi',
    ects: 6,
    theory: { '01': [[1, 13, 3]] },
    prereq: 'MATH 202 ve CMPE 212',
    scores: [8, 8, 7],
    workload: 190,
  },
  // Tüm Seçmeli Dersler: dil ve sosyal seçmeliler
  {
    code: 'SPAN 101',
    name: 'İspanyolca I',
    ects: 5,
    theory: { '01': [[1, 12, 2]], '02': [[3, 15, 2]] },
    scores: [3, 3, 2],
    workload: 100,
    tags: ['Devam zorunlu'],
  },
  {
    code: 'GER 101',
    name: 'Almanca I',
    ects: 5,
    theory: { '01': [[0, 15, 2]], '02': [[4, 9, 2]] },
    scores: [3, 4, 2],
    workload: 105,
    tags: ['Devam zorunlu'],
  },
  {
    code: 'ITAL 101',
    name: 'İtalyanca I',
    ects: 5,
    theory: { '01': [[2, 15, 2]] },
    scores: [3, 3, 2],
    workload: 100,
    tags: ['Devam zorunlu'],
  },
  {
    code: 'FILM 201',
    name: 'Sinema Tarihi',
    ects: 5,
    theory: { '01': [[3, 17, 3]] },
    scores: [3, 4, 4],
    workload: 110,
  },
  {
    code: 'PSY 101',
    name: 'Psikolojiye Giriş',
    ects: 5,
    theory: { '01': [[1, 9, 3]], '02': [[4, 13, 3]] },
    scores: [4, 5, 0],
    workload: 115,
  },
  {
    code: 'MUS 120',
    name: 'Müzik Dinleme Kültürü',
    ects: 4,
    theory: { '01': [[2, 17, 2]] },
    scores: [2, 3, 3],
    workload: 90,
  },
  {
    code: 'PHIL 101',
    name: 'Felsefeye Giriş',
    ects: 5,
    theory: { '01': [[0, 13, 3]] },
    scores: [5, 6, 5],
    workload: 125,
  },
  {
    code: 'ECON 101',
    name: 'İktisada Giriş',
    ects: 6,
    theory: { '01': [[3, 9, 3]], '02': [[0, 16, 3]] },
    scores: [5, 6, 0],
    workload: 135,
  },
  {
    code: 'HIST 202',
    name: 'Türk Sinema ve Toplum',
    ects: 5,
    theory: { '01': [] },
    online: ['01'],
    scores: [3, 4, 4],
    workload: 100,
  },
  // Diğer fakülteler (arama için)
  {
    code: 'LAW 104',
    name: 'Anayasa Hukuku',
    ects: 6,
    theory: { '01': [[1, 10, 3]] },
    scores: [6, 7, 0],
    workload: 150,
  },
  {
    code: 'BUS 202',
    name: 'Pazarlama İlkeleri',
    ects: 6,
    theory: { '01': [[2, 13, 3]], '02': [[4, 10, 3]] },
    scores: [4, 5, 5],
    workload: 130,
  },
  {
    code: 'ARCH 102',
    name: 'Mimari Tasarım Stüdyosu II',
    ects: 8,
    theory: {
      '01': [
        [0, 9, 4],
        [3, 9, 4],
      ],
    },
    scores: [6, 7, 8],
    workload: 220,
  },
  {
    code: 'COMM 110',
    name: 'Görsel Kültür',
    ects: 5,
    theory: { '01': [[4, 15, 3]] },
    scores: [3, 4, 4],
    workload: 110,
  },
];

const range = (start: number, len: number) => Array.from({ length: len }, (_, i) => start + i);

function toCourse(spec: Spec, i: number): Course & { termId: string } {
  const room = (k: number) => `S-${['E1', 'E2', 'E3', 'ÇSM'][k % 4]} ${101 + ((i * 7 + k) % 300)}`;
  const sections: Section[] = [];
  let k = 0;
  for (const [code, slots] of Object.entries(spec.theory)) {
    sections.push({
      id: `${spec.code}.${code}`,
      code,
      parent: null,
      online: spec.online?.includes(code) ?? false,
      kind: 'teori',
      sessions: slots.map(([day, start, len]) => ({
        day,
        hours: range(start, len),
        room: room(k),
        instructors: [HOCA[(i + k++) % HOCA.length]!],
      })),
    });
  }
  for (const [code, [day, start, len]] of Object.entries(spec.subs ?? {})) {
    sections.push({
      id: `${spec.code}.${code}`,
      code,
      parent: code.split('/')[0]!,
      online: false,
      kind: spec.subKind ?? 'uygulama',
      sessions: [
        { day, hours: range(start, len), room: room(k), instructors: [HOCA[(i + k++ + 3) % HOCA.length]!] },
      ],
    });
  }
  return {
    termId: DEMO_ID,
    code: spec.code,
    name: spec.name,
    sourceUrl: '',
    ects: spec.ects,
    ...(spec.prereq ? { prereqText: spec.prereq } : {}),
    sections,
  };
}

const TYPES = ['Ara Sınav', 'Dönem Sonu Sınavı', 'Proje'] as const;
const WEIGHTS: Record<string, [number, number, number]> = {
  '111': [30, 40, 30],
  '110': [40, 60, 0],
  '101': [40, 0, 60],
  '011': [0, 60, 40],
};

function toDetail(spec: Spec): CourseDetail {
  const has = spec.scores.map((s) => (s > 0 ? '1' : '0')).join('');
  const w = WEIGHTS[has] ?? [30, 40, 30];
  return {
    ects: spec.ects,
    year: Number(/\d/.exec(spec.code)?.[0] ?? 1),
    theoryHours: 3,
    practiceHours: spec.subs ? 2 : 0,
    workloadHours: spec.workload,
    assessment: TYPES.map((type, j) => ({ type, count: 1, percent: w[j]! })).filter((a) => a.percent > 0),
    prereqCodes: spec.prereq?.match(/[A-Z]{2,5} \d{3}/g) ?? [],
    weeklyTopics: [],
  };
}

function toRating(spec: Spec): CourseRating {
  return {
    code: spec.code,
    components: TYPES.map((type, j) => ({
      type,
      score: spec.scores[j]!,
      reason: 'Örnek puan; gerçek ders değerlendirmesi değildir.',
    })).filter((c) => c.score > 0),
    tags: spec.tags ?? [],
  };
}

type Sem = NonNullable<Term['programs']>[number]['semesters'][number];
const sem = (year: number, semester: 'GÜZ' | 'BAHAR', items: string[]): Sem => ({
  year,
  semester,
  items: items.map((item) => ({ item, credits: /^[A-Z]{2,5} \d{3}$/.test(item) ? 6 : 5 })),
});

function demoSemesters(): NonNullable<Term['programs']>[number]['semesters'] {
  const out: NonNullable<Term['programs']>[number]['semesters'] = [];
  for (const r of parseCurriculum(SAMPLE_CURRICULUM)) {
    let sem = out.find((x) => x.year === r.year && x.semester === r.semester);
    if (!sem) out.push((sem = { year: r.year, semester: r.semester, items: [] }));
    sem.items.push({ item: r.item, credits: r.credits });
  }
  return out;
}

export function buildDemoTerm(updatedAt = '2026-12-05'): Term {
  const { term } = mergeCourses(
    SPECS.map(toCourse),
    {
      id: DEMO_ID,
      label: 'Örnek dönem (gerçek veri değil)',
      updatedAt,
      startDate: '2027-01-25',
      endDate: '2027-05-07',
      registration: { start: '2027-01-18', end: '2027-01-22' },
      academicYear: YEAR,
    },
    SPECS.map((s): DetailFile => ({ code: s.code, academicYear: YEAR, detail: toDetail(s) })),
    SPECS.map(toRating),
  );
  for (const c of term.courses) if (c.difficulty) c.difficulty.source = 'ornek';
  return {
    ...term,
    demo: true,
    difficultyInfo: {
      method: 'Örnek puanlar: bu dönem gerçek değil, puanlar elle uyduruldu.',
      by: 'Clashless örnek verisi',
      date: updatedAt,
    },
    // Örnek bölüm müfredatı ("Bölümünü seç"): örnek öğrencinin müfredat satırlarından.
    programs: [
      {
        id: 'cmpe-ornek',
        name: 'Bilgisayar Mühendisliği (örnek)',
        faculty: 'Mühendislik ve Doğa Bilimleri',
        semesters: [
          ...demoSemesters(),
          // 3. ve 4. yıl: örnek (gerçek müfredat değil)
          sem(3, 'GÜZ', ['CMPE 341', 'CMPE 361', 'CMPE Fakülte Listesi', 'Tüm Seçmeli Dersler Listesi']),
          sem(3, 'BAHAR', ['CMPE 352', 'CMPE 374', 'CMPE Fakülte Listesi', 'Tüm Seçmeli Dersler Listesi']),
          sem(4, 'GÜZ', ['CMPE 415', 'CMPE Fakülte Listesi', 'Tüm Seçmeli Dersler Listesi']),
          sem(4, 'BAHAR', ['CMPE Fakülte Listesi', 'CMPE Fakülte Listesi', 'Tüm Seçmeli Dersler Listesi']),
        ],
      },
      {
        // İki yıllık (ön lisans) örnek: dönem seçimi bölümün uzunluğuna göre değişir.
        id: 'bp-ornek',
        name: 'Bilgisayar Programcılığı (örnek, ön lisans)',
        faculty: 'Meslek Yüksekokulu',
        semesters: [
          sem(1, 'GÜZ', ['CMPE 100', 'ENG 101', 'MATH 101']),
          sem(1, 'BAHAR', ['CMPE 341', 'ENG 202', 'Tüm Seçmeli Dersler Listesi']),
          sem(2, 'GÜZ', ['CMPE 211', 'CMPE 221', 'Tüm Seçmeli Dersler Listesi']),
          sem(2, 'BAHAR', ['CMPE 352', 'CMPE 361', 'Tüm Seçmeli Dersler Listesi']),
        ],
      },
    ],
    electiveLists: [
      { name: 'CMPE Fakülte Listesi', codes: ['CMPE 341', 'CMPE 352', 'CMPE 361', 'CMPE 374', 'CMPE 415'] },
    ],
  };
}

function main() {
  const outDir = resolve('public', 'data');
  mkdirSync(outDir, { recursive: true });
  const term = buildDemoTerm();
  writeFileSync(join(outDir, `${DEMO_ID}.json`), JSON.stringify(term));
  const indexPath = join(outDir, 'terms.json');
  const index: { id: string; demo?: boolean }[] = existsSync(indexPath)
    ? JSON.parse(readFileSync(indexPath, 'utf8'))
    : [];
  if (index.some((t) => t.id !== DEMO_ID)) {
    console.log('Gerçek dönem var; örnek dönem dönem listesine eklenmedi.');
  } else {
    writeFileSync(
      indexPath,
      JSON.stringify([{ id: DEMO_ID, label: term.label, updatedAt: term.updatedAt, demo: true }], null, 2) +
        '\n',
    );
  }
  console.log(`✓ örnek dönem: ${term.courses.length} ders → public/data/${DEMO_ID}.json`);
}

if (process.argv[1]?.endsWith('build-demo.ts')) main();
