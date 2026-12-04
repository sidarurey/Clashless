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

  it('boş program 0 puan', () => {
    expect(scoreSchedule(sessionsToMask([]), DEFAULT_PREFS)).toBe(0);
  });
});
