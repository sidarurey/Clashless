import { DEFAULT_PREFS } from '../solver/solve.ts';
import { decodeState, encodeState } from '../state/urlState.ts';
import { normalizeBlocked } from './blocked.ts';

describe('meşgul saat adı (G-047)', () => {
  it('birleşince ad korunur', () => {
    expect(
      normalizeBlocked([
        { day: 1, from: 13, to: 14 },
        { day: 1, from: 14, to: 16, label: 'İş' },
      ]),
    ).toEqual([{ day: 1, from: 13, to: 16, label: 'İş' }]);
  });

  it('paylaşım linkinde ad gider ve gelir; adsız eski link de çalışır', () => {
    const blocked = [
      { day: 2 as const, from: 9, to: 10, label: 'Kulüp' },
      { day: 3 as const, from: 12, to: 12 },
    ];
    const hash = encodeState({ termId: 't', cart: [], prefs: { ...DEFAULT_PREFS, blocked } });
    expect(decodeState(hash, new Set())?.state.prefs.blocked).toEqual(blocked);
  });
});
