import { sessionsToMask } from './masks.ts';
import { scoreSchedule } from './score.ts';
import { DEFAULT_PREFS } from './solve.ts';

describe('scoreSchedule', () => {
  it('boşluk saati × 3 + gün sayısı × 2', () => {
    const mask = sessionsToMask([{ day: 0, hours: [9, 13], room: '', instructors: [] }]);
    expect(scoreSchedule(mask, { ...DEFAULT_PREFS, minimizeGaps: true })).toBe(11);
  });

  it('minimizeGaps kapalıyken boşluk sayılmaz', () => {
    const mask = sessionsToMask([{ day: 0, hours: [9, 13], room: '', instructors: [] }]);
    expect(scoreSchedule(mask, { ...DEFAULT_PREFS, minimizeGaps: false })).toBe(2);
  });

  it('öğle arası tercihi açıkken 12:00–14:00 boşluğu cezaya sayılmaz (G-023)', () => {
    const mask = sessionsToMask([{ day: 0, hours: [11, 14], room: '', instructors: [] }]);
    // 11 ve 14 dolu; 12 ve 13 boş: öğle arası kapalıyken 2 boşluk (6), açıkken 0
    expect(scoreSchedule(mask, { ...DEFAULT_PREFS, minimizeGaps: true })).toBe(8);
    expect(scoreSchedule(mask, { ...DEFAULT_PREFS, minimizeGaps: true, lunchBreak: true })).toBe(2);
    // Öğle dışındaki boşluk yine sayılır: 9 ve 13 dolu → 10, 11 ceza; 12 değil
    const other = sessionsToMask([{ day: 0, hours: [9, 13], room: '', instructors: [] }]);
    expect(scoreSchedule(other, { ...DEFAULT_PREFS, minimizeGaps: true, lunchBreak: true })).toBe(8);
  });

  it('boş program 0 puan', () => {
    expect(scoreSchedule(sessionsToMask([]), DEFAULT_PREFS)).toBe(0);
  });
});
