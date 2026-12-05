// B grubu 2: hızlı tercihler, section'da derslik/hoca, ağır dönem ipucu, plan geri alma.
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.tsx';
import type { Course } from '../data/schema.ts';
import { buildOptions } from '../solver/options.ts';
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { useStore } from '../state/store.ts';
import { PreferencesPanel } from './Preferences.tsx';
import { Results } from './Results.tsx';
import { SectionPicker } from './SectionPicker.tsx';

const hard = (code: string, day: 0 | 1, h: number): Course => ({
  code,
  name: code,
  sourceUrl: '',
  ects: 6,
  difficulty: { overall: 8, components: [], workloadScore: 8, tags: [] },
  sections: [
    {
      id: `${code}.01`,
      code: '01',
      parent: null,
      online: false,
      sessions: [{ day, hours: [h], room: 'S-E1 101', instructors: ['Dr. Deneme'] }],
    },
  ],
});

describe('hızlı tercihler', () => {
  it('tek dokunuşla açar/kapatır ve durumunu gösterir', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sabah dersi yok' }));
    expect(onChange).toHaveBeenLastCalledWith({ earliestHour: 10 });
    await userEvent.click(screen.getByRole('button', { name: 'Cuma boş' }));
    expect(onChange).toHaveBeenLastCalledWith({ freeDays: [4] });
    rerender(<PreferencesPanel prefs={{ ...DEFAULT_PREFS, earliestHour: 10 }} onChange={onChange} />);
    const btn = screen.getByRole('button', { name: 'Sabah dersi yok' });
    expect(btn).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(btn);
    expect(onChange).toHaveBeenLastCalledWith({ earliestHour: null });
  });
});

describe('section listesinde derslik ve hoca', () => {
  it('gün/saatin yanında yazar', () => {
    const c = hard('AA 301', 0, 9);
    render(<SectionPicker course={c} chosen={[]} onPin={() => {}} onExclude={() => {}} />);
    expect(screen.getByText(/S-E1 101 · Dr\. Deneme/)).toBeInTheDocument();
  });
});

describe('ağır dönem ipucu', () => {
  it('ortalama zorluk 7 ve üstüyse kolay seçmelilere yönlendirir', () => {
    const a = hard('AA 301', 0, 9);
    const b = hard('BB 301', 1, 9);
    const result = {
      schedules: [
        {
          options: [buildOptions(a)[0]!, buildOptions(b)[0]!],
          droppedCourses: [],
          conflictSlots: [],
          score: 1,
        },
      ],
      truncated: false,
      elapsedMs: 1,
    };
    render(<Results result={result} courses={[a, b]} index={0} onIndex={() => {}} />);
    expect(screen.getByText(/Bu dönem ağır görünüyor \(ortalama zorluk 8\/10\)/)).toBeInTheDocument();
  });
});

describe('AKTS sınırı ve plan geri alma (App)', () => {
  const term = {
    id: '2026-2',
    label: 'Bahar',
    updatedAt: '2026-12-05',
    courses: [hard('AA 301', 0, 9), hard('BB 301', 1, 9)],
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
  const ready = async () => {
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
  };

  it('sınır aşılınca uyarır', async () => {
    await ready();
    act(() => {
      useStore.getState().addCourse('AA 301');
      useStore.getState().addCourse('BB 301');
    });
    await userEvent.clear(screen.getByLabelText('AKTS sınırın'));
    await userEvent.type(screen.getByLabelText('AKTS sınırın'), '10');
    expect(await screen.findByText(/AKTS sınırını aşıyor \(12 > 10\)/)).toBeInTheDocument();
  });

  it('plan yükleme ve silme geri alınabilir', async () => {
    await ready();
    act(() => {
      useStore.getState().addCourse('AA 301');
      useStore.getState().savePlan('A planı');
      useStore.getState().clearCart();
      useStore.getState().addCourse('BB 301');
    });
    await userEvent.click(screen.getByRole('button', { name: 'A planı' }));
    expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['AA 301']);
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }));
    expect(useStore.getState().cart.map((c) => c.courseCode)).toEqual(['BB 301']);
    await userEvent.click(screen.getByRole('button', { name: 'A planı planını sil' }));
    expect(useStore.getState().savedPlans).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Geri al' }));
    expect(useStore.getState().savedPlans.map((p) => p.name)).toEqual(['A planı']);
  });
});
