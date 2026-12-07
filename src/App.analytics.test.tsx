import { act, render, screen, waitFor } from '@testing-library/react';
import { track } from '@vercel/analytics';
vi.mock('@vercel/analytics', () => ({ track: vi.fn() }));

import App from './App.tsx';
import { useStore } from './state/store.ts';

const term = {
  id: '2026-2',
  label: '2026-2027 Bahar',
  updatedAt: '2026-12-05',
  courses: [
    {
      code: 'AA 101',
      name: 'Aa',
      sourceUrl: '',
      ects: 6,
      sections: [
        {
          id: 'AA 101.01',
          code: '01',
          parent: null,
          online: false,
          sessions: [{ day: 0, hours: [9], room: 'R', instructors: [] }],
        },
        {
          id: 'AA 101.02',
          code: '02',
          parent: null,
          online: false,
          sessions: [{ day: 1, hours: [9], room: 'R', instructors: [] }],
        },
      ],
    },
    {
      code: 'BB 101',
      name: 'Bb',
      sourceUrl: '',
      ects: 5,
      sections: [
        {
          id: 'BB 101.01',
          code: '01',
          parent: null,
          online: false,
          sessions: [
            { day: 0, hours: [9], room: 'R', instructors: [] },
            { day: 1, hours: [9], room: 'R', instructors: [] },
          ],
        },
        {
          id: 'BB 101.02',
          code: '02',
          parent: null,
          online: false,
          sessions: [{ day: 2, hours: [9], room: 'R', instructors: [] }],
        },
      ],
    },
  ],
};

beforeEach(() => {
  useStore.getState().reset();
  vi.spyOn(globalThis, 'fetch').mockImplementation(
    async (url) =>
      new Response(
        JSON.stringify(
          String(url).endsWith('terms.json')
            ? [{ id: term.id, label: term.label, updatedAt: term.updatedAt }]
            : term,
        ),
      ),
  );
});

// G-163: analitik olaylarında ders kodu, ders adı ya da not gitmez; yalnız sayılar.
describe('analitik gizliliği', () => {
  it('track parametreleri yalnız sayı, ders bilgisi yok', async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
    act(() => {
      useStore.getState().addCourse('AA 101');
      useStore.getState().addCourse('BB 101');
    });
    await screen.findByText(/program bulundu/);
    await waitFor(() => expect(track).toHaveBeenCalled());
    for (const [name, params] of vi.mocked(track).mock.calls) {
      const text = JSON.stringify([name, params]);
      for (const c of term.courses) {
        expect(text).not.toContain(c.code);
        expect(text).not.toContain(c.code.replace(' ', ''));
      }
      for (const v of Object.values(params ?? {})) expect(typeof v).toBe('number');
    }
  });
});
