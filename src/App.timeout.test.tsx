import { render, screen } from '@testing-library/react';
import App from './App.tsx';
import { useStore } from './state/store.ts';
import { CMPE351 } from './test-data/courses.ts';

vi.mock('./solver/useSolver.ts', () => ({
  useSolver: () => ({
    running: false,
    result: { schedules: [], truncated: true, timedOut: true, elapsedMs: 1500 },
  }),
}));

it('M1 — arama süresi dolunca "program yok" yerine açık mesaj', async () => {
  const terms = [{ id: '2026-1', label: 'Güz', updatedAt: '2026-12-04' }];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({
      ok: true,
      json: async () => (url.endsWith('terms.json') ? terms : { ...terms[0], courses: [CMPE351] }),
    })),
  );
  useStore.getState().reset();
  useStore.getState().replace({
    termId: '2026-1',
    cart: [{ courseCode: 'CMPE 351', required: true, allowCrossLab: false }],
    prefs: useStore.getState().prefs,
  });
  render(<App />);
  expect(await screen.findByText(/Arama süresi doldu/)).toBeInTheDocument();
  vi.unstubAllGlobals();
});
