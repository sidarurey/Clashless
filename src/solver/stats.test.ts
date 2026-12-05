import { describe, expect, it } from 'vitest';
import type { Course } from '../data/schema.ts';
import { buildOptions } from './options.ts';
import { fitsSchedule, registrationList, scheduleStats } from './stats.ts';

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
    expect(scheduleStats(schedule.options, courses)).toEqual({
      days: 2,
      gapHours: 2, // Pazartesi 11 ve 12 boş
      earliest: 9,
      latestEnd: 17, // Çarşamba 16:00–16:50 → 17:00'de biter
      ects: 11,
      ectsUnknown: 0,
    });
  });
  it('AKTS bilinmeyen dersleri sayar', () => {
    expect(scheduleStats([buildOptions(CC)[0]!], courses).ectsUnknown).toBe(1);
  });
  it('boş program', () => {
    expect(scheduleStats([], courses)).toEqual({
      days: 0,
      gapHours: 0,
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
});
