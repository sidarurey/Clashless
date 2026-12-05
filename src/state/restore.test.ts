// Bozuk kayıt onarımı: cihazdaki kayıt alan alan doğrulanır; bozuk alan varsayılana döner, diğerleri kalır.
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { restorePersisted } from './restore.ts';
import { STORAGE_KEY, useStore } from './store.ts';

const item = (courseCode: string) => ({ courseCode, required: true, allowCrossLab: false });

describe('restorePersisted', () => {
  it('geçerli kaydı olduğu gibi korur', () => {
    const good = {
      termId: '2026-2',
      cart: [{ ...item('AA 101'), pinnedSectionIds: ['AA 101.01'], excludedSectionIds: [] }],
      prefs: { ...DEFAULT_PREFS, freeDays: [4], earliestHour: 10 },
      savedPlans: [
        {
          name: 'A planı',
          termId: '2026-2',
          cart: [item('AA 101')],
          prefs: DEFAULT_PREFS,
          savedAt: '2026-12-05',
        },
      ],
      autoAdded: ['2026-2:AA 101'],
      favorites: ['AA 101.01'],
      ectsLimit: 30,
      programChoice: { programId: 'cmpe', year: 2, semester: 'BAHAR' },
      curriculumText: 'metin',
      rememberStatus: true,
    };
    expect(restorePersisted(good)).toEqual(good);
  });

  it('nesne olmayan kayıtta hiçbir alan vermez (hepsi varsayılan)', () => {
    expect(restorePersisted(null)).toEqual({});
    expect(restorePersisted('bozuk')).toEqual({});
    expect(restorePersisted([1, 2])).toEqual({});
  });

  it('bozuk sepet alanı atılır, diğer alanlar kalır', () => {
    const out = restorePersisted({ termId: '2026-2', cart: 'bozuk', favorites: ['x'] });
    expect(out).toEqual({ termId: '2026-2', favorites: ['x'] });
  });

  it('sepetteki bozuk ders atılır, sağlam dersler kalır', () => {
    const out = restorePersisted({ cart: [item('AA 101'), { courseCode: 5 }, null, item('BB 102')] });
    expect(out.cart).toEqual([item('AA 101'), item('BB 102')]);
  });

  it('eksik bayraklı eski sepet öğesi atılmaz, varsayılan bayrak alır', () => {
    expect(restorePersisted({ cart: [{ courseCode: 'AA 101' }] }).cart).toEqual([item('AA 101')]);
  });

  it('tercihlerde yalnız bozuk alan varsayılana döner', () => {
    const out = restorePersisted({ prefs: { freeDays: 'pazartesi', earliestHour: 10, lunchBreak: 'evet' } });
    expect(out.prefs).toEqual({ ...DEFAULT_PREFS, earliestHour: 10 });
  });

  it('bozuk AKTS sınırı ve bölüm seçimi null olur', () => {
    expect(restorePersisted({ ectsLimit: 'otuz', programChoice: { programId: 1 } })).toEqual({
      ectsLimit: null,
      programChoice: null,
    });
    expect(restorePersisted({ ectsLimit: -5 })).toEqual({ ectsLimit: null });
  });

  it('bozuk plan atılır; sağlam planın tercihleri onarılır', () => {
    const out = restorePersisted({
      savedPlans: [
        { name: 'Bozuk' },
        { name: 'B planı', termId: '2026-2', cart: [item('AA 101')], prefs: { freeDays: 3 }, savedAt: 'x' },
      ],
    });
    expect(out.savedPlans).toEqual([
      { name: 'B planı', termId: '2026-2', cart: [item('AA 101')], prefs: DEFAULT_PREFS, savedAt: 'x' },
    ]);
  });

  it('dizilerdeki metin olmayan öğeler atılır', () => {
    expect(restorePersisted({ favorites: ['a', 3, null], autoAdded: 'x' })).toEqual({ favorites: ['a'] });
  });
});

describe('store: bozuk kayıtla açılış', () => {
  it('bozuk alanlı kayıttan sağlam alanları yükler, uygulama çökmez', async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        state: {
          termId: '2026-2',
          cart: [item('AA 101'), 'bozuk'],
          prefs: { freeDays: [9, 'x'], minimizeGaps: false },
          favorites: { a: 1 },
          ectsLimit: 30,
        },
        version: 0,
      }),
    );
    await useStore.persist.rehydrate();
    const s = useStore.getState();
    expect(s.termId).toBe('2026-2');
    expect(s.cart).toEqual([item('AA 101')]);
    expect(s.prefs).toEqual({ ...DEFAULT_PREFS, minimizeGaps: false });
    expect(s.favorites).toEqual([]);
    expect(s.ectsLimit).toBe(30);
    localStorage.removeItem(STORAGE_KEY);
    useStore.getState().reset();
  });
});
