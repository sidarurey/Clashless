import { decodeState, encodeState } from '../state/urlState.ts';
import { emptyMask } from './masks.ts';
import { scoreSchedule } from './score.ts';
import { DEFAULT_PREFS } from './solve.ts';

// K-011: kişisel önem kademeleri
const gapDay = () => {
  const m = emptyMask();
  m[0] = 0b101; // 09:00 ve 11:00, arada 1 saat boşluk
  return m;
};

describe('kişisel ağırlıklar (K-011)', () => {
  it('normal kademe eski puanı aynen verir', () => {
    expect(scoreSchedule(gapDay(), DEFAULT_PREFS)).toBe(2 + 3);
    expect(scoreSchedule(gapDay(), { ...DEFAULT_PREFS, weights: { gaps: 1, days: 1, early: 1 } })).toBe(5);
  });
  it('boşluk "çok", gün "az", sabah "çok"', () => {
    expect(scoreSchedule(gapDay(), { ...DEFAULT_PREFS, weights: { gaps: 2 } })).toBe(2 + 6);
    expect(scoreSchedule(gapDay(), { ...DEFAULT_PREFS, weights: { days: 0 } })).toBe(1 + 3);
    expect(scoreSchedule(gapDay(), { ...DEFAULT_PREFS, weights: { early: 2 } })).toBe(5 + 4);
  });
  it('paylaşım linkinde normal dışı kademeler taşınır', () => {
    const prefs = { ...DEFAULT_PREFS, weights: { gaps: 2 as const, days: 0 as const, early: 1 as const } };
    const back = decodeState(encodeState({ termId: 't', cart: [], prefs }), new Set());
    expect(back?.state.prefs.weights).toEqual({ gaps: 2, days: 0, early: 1 });
    const plain = decodeState(encodeState({ termId: 't', cart: [], prefs: DEFAULT_PREFS }), new Set());
    expect(plain?.state.prefs.weights).toBeUndefined();
  });
});
