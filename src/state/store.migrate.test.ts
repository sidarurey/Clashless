import { DEFAULT_PREFS } from '../solver/solve.ts';

it('eski sürümden kalan kayıtlı tercihlere yeni alanların varsayılanları eklenir', async () => {
  localStorage.setItem(
    'clashless:v1',
    JSON.stringify({
      state: {
        termId: '2026-1',
        cart: [],
        prefs: { freeDays: [4], earliestHour: null, minimizeGaps: true, maxConflictHours: 0 },
      },
      version: 0,
    }),
  );
  vi.resetModules();
  const { useStore } = await import('./store.ts');
  await useStore.persist.rehydrate();
  expect(useStore.getState().prefs).toEqual({ ...DEFAULT_PREFS, freeDays: [4] });
  localStorage.clear();
});
