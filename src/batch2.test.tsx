import { DEFAULT_PREFS } from './solver/solve.ts';
import { daysAgo, daysAgoText, scrollBehavior } from './ui/format.ts';
import { changedPrefCount } from './ui/prefsSummary.ts';

describe('G-144: veri yaşı', () => {
  it('gün farkını ve metni verir', () => {
    const now = new Date('2026-12-08T10:00:00');
    expect(daysAgo('2026-12-08', now)).toBe(0);
    expect(daysAgo('2026-12-04', now)).toBe(4);
    expect(daysAgo('bozuk', now)).toBeNull();
    expect(daysAgoText(0)).toBe('Veri bugün güncellendi');
    expect(daysAgoText(1)).toBe('Veri dün güncellendi');
    expect(daysAgoText(4)).toBe('Veri 4 gün önce güncellendi');
  });
});

describe('G-101: tercih rozeti', () => {
  it('varsayılandan farklı tercihleri sayar', () => {
    expect(changedPrefCount(DEFAULT_PREFS)).toBe(0);
    expect(
      changedPrefCount({ ...DEFAULT_PREFS, lunchBreak: !DEFAULT_PREFS.lunchBreak, anyFreeDay: true }),
    ).toBe(2);
  });
});

describe('G-121: hareket azaltma', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('reduced-motion açıksa anında kaydırır', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    expect(scrollBehavior()).toBe('auto');
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    expect(scrollBehavior()).toBe('smooth');
  });
});
