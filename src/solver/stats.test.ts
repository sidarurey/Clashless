import { describe, expect, it } from 'vitest';
import type { Course } from '../data/schema.ts';
import { mkOneHour } from '../test-data/courses.ts';
import { buildOptions } from './options.ts';
import {
  campusChanges,
  fitsSchedule,
  registrationList,
  scheduleStats,
  sortSchedules,
  weekendDays,
} from './stats.ts';

const sec = (course: string, code: string, day: 0 | 1 | 2 | 3 | 4, hours: number[], ins = 'Dr. A') => ({
  id: `${course}.${code}`,
  code,
  parent: code.includes('/') ? code.split('/')[0]! : null,
  online: false,
  sessions: [{ day, hours, room: 'R', instructors: [ins] }],
});

const AA: Course = {
  code: 'AA 101',
  name: 'A',
  sourceUrl: '',
  ects: 6,
  sections: [sec('AA 101', '01', 0, [9, 10]), sec('AA 101', '01/0101', 0, [13])],
};
const BB: Course = {
  code: 'BB 101',
  name: 'B',
  sourceUrl: '',
  ects: 5,
  sections: [sec('BB 101', '01', 2, [15, 16])],
};
const CC: Course = {
  code: 'CC 101',
  name: 'C',
  sourceUrl: '',
  sections: [sec('CC 101', '01', 0, [10]), sec('CC 101', '02', 3, [9])],
};
const DD: Course = { code: 'DD 101', name: 'D', sourceUrl: '', sections: [sec('DD 101', '01', 0, [9])] };
const courses = [AA, BB, CC, DD];
const schedule = { options: [buildOptions(AA)[0]!, buildOptions(BB)[0]!] };

describe('scheduleStats', () => {
  it('kampüs günü, boşluk saati, ilk/son saat ve AKTS', () => {
    expect(scheduleStats(schedule.options, courses)).toMatchObject({
      days: 2,
      gapHours: 2, // Pazartesi 11 ve 12 boş
      weeklyHours: 5, // Pzt 9, 10, 13 + Çar 15, 16
      earliest: 9,
      latestEnd: 17, // Çarşamba 16:00–17:00 → 17:00'de biter
      ects: 11,
      ectsUnknown: 0,
    });
  });
  it('online section kampüs gününe ve boşluğa sayılmaz, ders saatine sayılır (G-026)', () => {
    const OL: Course = {
      code: 'OL 101',
      name: 'O',
      sourceUrl: '',
      ects: 3,
      sections: [{ ...sec('OL 101', '01', 4, [12]), online: true }],
    };
    const AAOnlineLab: Course = {
      ...AA,
      sections: [AA.sections[0]!, { ...AA.sections[1]!, online: true }],
    };
    const st = scheduleStats([buildOptions(AAOnlineLab)[0]!, buildOptions(OL)[0]!], [AAOnlineLab, OL]);
    expect(st.days).toBe(1); // yalnız Pazartesi (Cuma online)
    expect(st.gapHours).toBe(0); // Pazartesi 13:00 lab online: 11–12 boşluk sayılmaz
    expect(st.weeklyHours).toBe(4);
  });
  it('AKTS bilinmeyen dersleri sayar', () => {
    expect(scheduleStats([buildOptions(CC)[0]!], courses).ectsUnknown).toBe(1);
  });
  it('boş program', () => {
    expect(scheduleStats([], courses)).toEqual({
      dayRanges: [],
      days: 0,
      gapHours: 0,
      weeklyHours: 0,
      earliest: null,
      latestEnd: null,
      ects: 0,
      ectsUnknown: 0,
    });
  });
});

describe('fitsSchedule', () => {
  it('en az bir seçeneği boş saatlere sığan ders: true', () => {
    expect(fitsSchedule(CC, schedule.options)).toBe(true); // 02 Perşembe 9
  });
  it('hiçbir seçeneği sığmayan ders: false', () => {
    expect(fitsSchedule(DD, schedule.options)).toBe(false);
  });
  it('programda olan ders kendisiyle çakışmış sayılmaz', () => {
    expect(fitsSchedule(AA, schedule.options)).toBe(true);
  });
});

describe('registrationList', () => {
  it("SIS'e girilecek ders ve section kodları, sırayla", () => {
    expect(registrationList(schedule.options)).toBe('AA 101 — 01, 01/0101\nBB 101 — 01');
  });

  it('alttan, paket ve seçmelileri SIS sırasına dizer; seçmeli işareti alttan dersini değiştirmez', () => {
    expect(
      registrationList([buildOptions(CC)[0]!, buildOptions(AA)[0]!, buildOptions(BB)[0]!], {
        retakes: new Set(['BB 101']),
        electives: new Set(['AA 101', 'BB 101']),
      }),
    ).toBe('1. Alttan\nBB 101 — 01\n\n2. Paket\nCC 101 — 01\n\n3. Seçmeli\nAA 101 — 01, 01/0101');
  });

  it('tek adım varsa başlık eklemez (ders durumu yokken liste eskisi gibi)', () => {
    expect(registrationList([buildOptions(AA)[0]!], { retakes: new Set(), electives: new Set() })).toBe(
      'AA 101 — 01, 01/0101',
    );
  });

  it('boş adımı atlar, kalan iki adımı başlıkla verir', () => {
    expect(
      registrationList([buildOptions(AA)[0]!, buildOptions(BB)[0]!], { electives: new Set(['BB 101']) }),
    ).toBe('2. Paket\nAA 101 — 01, 01/0101\n\n3. Seçmeli\nBB 101 — 01');
  });
});

describe('sortSchedules', () => {
  const mk = (code: string, day: 0 | 1 | 2 | 3 | 4, hours: number[]): Course => ({
    code,
    name: code,
    sourceUrl: '',
    sections: [sec(code, '01', day, hours)],
  });
  const X = mk('XX 101', 0, [9]);
  const Y = mk('YY 101', 0, [13]); // Pazartesi 9 ve 13: 3 saat boşluk, 1 gün
  const Z = mk('ZZ 101', 2, [11]); // Çarşamba 11: 2 gün, boşluk yok, geç başlar
  const all = [X, Y, Z];
  const a = {
    options: [buildOptions(X)[0]!, buildOptions(Y)[0]!],
    droppedCourses: [],
    conflictSlots: [],
    score: 1,
  };
  const b = {
    options: [buildOptions(X)[0]!, buildOptions(Z)[0]!],
    droppedCourses: [],
    conflictSlots: [],
    score: 2,
  };
  const c = { options: [buildOptions(Z)[0]!], droppedCourses: [], conflictSlots: [], score: 3 };

  it('puan (varsayılan) sırasını korur', () => {
    expect(sortSchedules([a, b, c], 'puan', all)).toEqual([a, b, c]);
  });
  it('en az gün', () => {
    expect(sortSchedules([b, a], 'gun', all)[0]).toBe(a);
  });
  it('en az boşluk', () => {
    expect(sortSchedules([a, b], 'bosluk', all)[0]).toBe(b);
  });
  it('en geç başlayan', () => {
    expect(sortSchedules([a, b, c], 'gec', all)[0]).toBe(c);
  });
});

describe('campusChanges', () => {
  it('aynı gün arka arkaya farklı kampüs: uyarı; arada boş saat varsa yok', () => {
    const A: Course = {
      code: 'AA 201',
      name: 'A',
      sourceUrl: '',
      sections: [
        {
          ...sec('AA 201', '01', 0, [9, 10]),
          sessions: [{ day: 0, hours: [9, 10], room: 'S-E1 101', instructors: [] }],
        },
      ],
    };
    const B: Course = {
      code: 'BB 201',
      name: 'B',
      sourceUrl: '',
      sections: [
        {
          ...sec('BB 201', '01', 0, [11]),
          sessions: [{ day: 0, hours: [11], room: 'K-201', instructors: [] }],
        },
      ],
    };
    const C: Course = {
      code: 'CC 201',
      name: 'C',
      sourceUrl: '',
      sections: [
        {
          ...sec('CC 201', '01', 0, [14]),
          sessions: [{ day: 0, hours: [14], room: 'S-E2 105', instructors: [] }],
        },
      ],
    };
    const opts = [A, B, C].map((x) => buildOptions(x)[0]!);
    expect(campusChanges(opts, [A, B, C])).toEqual([{ day: 0, hour: 11, from: 'S', to: 'K' }]);
  });
});

describe('weekendDays', () => {
  it('dönemde ders olan hafta sonu günlerini verir', () => {
    const sat: Course = { code: 'EE 101', name: 'E', sourceUrl: '', sections: [sec('EE 101', '01', 0, [9])] };
    sat.sections[0]!.sessions[0]!.day = 5;
    expect(weekendDays([AA, BB])).toEqual([]);
    expect(weekendDays([AA, sat])).toEqual([5]);
  });
});

it('G-049: gün gün ilk başlangıç–son bitiş', () => {
  const A = mkOneHour('AA 101', [['01', 0, 9]]);
  const B = mkOneHour('BB 101', [['01', 0, 12]]);
  const C = mkOneHour('CC 101', [['01', 2, 14]]);
  const opts = [A, B, C].map((c) => buildOptions(c)[0]!);
  expect(scheduleStats(opts, [A, B, C]).dayRanges).toEqual([
    { day: 0, from: 9, to: 13 },
    { day: 2, from: 14, to: 15 },
  ]);
});
