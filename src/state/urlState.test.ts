import { DEFAULT_PREFS } from '../solver/solve.ts';
import { decodeState, encodeState, type SharedState } from './urlState.ts';

const state: SharedState = {
  termId: '2026-2',
  cart: [
    { courseCode: 'CMPE 351', required: true, allowCrossLab: false, pinnedSectionIds: ['CMPE 351.02'] },
    { courseCode: 'TÜRK 101', required: false, allowCrossLab: true, excludedSectionIds: ['TÜRK 101.01'] },
  ],
  prefs: {
    freeDays: [4],
    earliestHour: 10,
    latestHour: 18,
    minimizeGaps: false,
    maxConflictHours: 1,
    blocked: [],
    lunchBreak: false,
    fewerDays: false,
  },
};
const known = new Set(['CMPE 351', 'TÜRK 101']);

describe('urlState', () => {
  it('kodla-çöz gidiş dönüşü aynı durumu verir (Türkçe karakterler dahil)', () => {
    const hash = encodeState(state);
    expect(hash).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(decodeState(hash, known)).toEqual({ state, unknownCourses: [] });
  });

  it('dönemde olmayan dersi atlar ve bildirir', () => {
    const r = decodeState(encodeState(state), new Set(['CMPE 351']));
    expect(r?.state.cart.map((c) => c.courseCode)).toEqual(['CMPE 351']);
    expect(r?.unknownCourses).toEqual(['TÜRK 101']);
  });

  it('bozuk hash için null döner', () => {
    expect(decodeState('%%%bozuk', known)).toBeNull();
    expect(decodeState('', known)).toBeNull();
    expect(decodeState(btoa('{"x":1}'), known)).toBeNull();
  });

  it('eksik tercihleri varsayılanla doldurur', () => {
    const r = decodeState(encodeState({ ...state, prefs: DEFAULT_PREFS }), known);
    expect(r?.state.prefs).toEqual(DEFAULT_PREFS);
  });
});

describe('urlState — gizlilik', () => {
  it('öğrenci müfredatı/notları paylaşım linkine girmez', () => {
    const withStudent = { ...state, curriculumText: 'CMPE 101\t6\t2024/Bahar\tCMPE 101\tD+' } as SharedState;
    const hash = encodeState(withStudent);
    const json = new TextDecoder().decode(
      Uint8Array.from(
        atob(hash.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((hash.length + 3) % 4)),
        (ch) => ch.charCodeAt(0),
      ),
    );
    expect(json).not.toContain('D+');
    expect(json).not.toContain('2024/Bahar');
  });
});

describe('urlState — yeni tercihler', () => {
  it('meşgul saatler, öğle arası ve az gün linkte taşınır', () => {
    const s2 = {
      ...state,
      prefs: {
        ...state.prefs,
        blocked: [{ day: 1 as const, from: 13, to: 15 }],
        lunchBreak: true,
        fewerDays: true,
      },
    };
    expect(decodeState(encodeState(s2), known)?.state.prefs).toEqual(s2.prefs);
  });

  it('en geç saat alanı olmayan eski link açılır; sınır yok sayılır', () => {
    // Sınır yokken link yeni alanı hiç taşımaz: eski sürümün ürettiği linkle aynıdır.
    const old = encodeState({ ...state, prefs: { ...state.prefs, latestHour: null } });
    expect(decodeState(old, known)?.state.prefs.latestHour).toBeNull();
    expect(decodeState(encodeState(state), known)?.state.prefs.latestHour).toBe(18);
  });
});
