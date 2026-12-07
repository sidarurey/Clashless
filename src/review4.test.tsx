// Bağımsız inceleme (4. tur) bulguları: önce kırmızı, sonra yeşil.
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Course } from './data/schema.ts';
import { buildOptions } from './solver/options.ts';
import type { SolveResult } from './solver/solve.ts';
import { useStore } from './state/store.ts';
import { decodeState } from './state/urlState.ts';
import { Compare } from './ui/Compare.tsx';
import { countdownText, lockedShareState } from './ui/registration.ts';
import { RegistrationMode } from './ui/RegistrationMode.tsx';
import { Results } from './ui/Results.tsx';
import { metaFromArgs } from '../tools/merge-term.ts';

const mk = (code: string, secs: [string, 0 | 1 | 2 | 3, number][]): Course => ({
  code,
  name: code,
  sourceUrl: '',
  sections: secs.map(([s, day, h]) => ({
    id: `${code}.${s}`,
    code: s,
    parent: null,
    online: false,
    sessions: [{ day, hours: [h], room: 'R', instructors: [] }],
  })),
});
const A = mk('AA 101', [
  ['01', 0, 9],
  ['02', 1, 9],
  ['03', 2, 9],
]);
const sched = (i: number) => ({
  options: [buildOptions(A)[i]!],
  droppedCourses: [],
  conflictSlots: [],
  score: i,
});
const result: SolveResult = { schedules: [sched(0), sched(1), sched(2)], truncated: false, elapsedMs: 1 };

describe('I1 --kayit birleştirmede dönem dosyasına girer', () => {
  it('kayıt tarihleri okunur ve doğrulanır', () => {
    const args: Record<string, string> = { kayit: '2027-01-18,2027-01-22', holidays: '2027-03-10' };
    const meta = metaFromArgs('2026-2', 'Bahar', (k) => args[k], new Date(2026, 11, 5));
    expect(meta.registration).toEqual({ start: '2027-01-18', end: '2027-01-22' });
    expect(meta.holidays).toEqual(['2027-03-10']);
    expect(() => metaFromArgs('2026-2', 'Bahar', (k) => ({ kayit: '18.01.2027' })[k], new Date())).toThrow(
      /--kayit/,
    );
  });

  it('--kayit-saat açılış saatini ekler; bozuk saat ya da --kayit olmadan hata (G-009)', () => {
    const get = (o: Record<string, string>) => (k: string) => o[k];
    const now = new Date(2026, 11, 5);
    expect(
      metaFromArgs('2026-2', 'Bahar', get({ kayit: '2027-01-18,2027-01-22', 'kayit-saat': '10:00' }), now)
        .registration,
    ).toEqual({ start: '2027-01-18', end: '2027-01-22', startTime: '10:00' });
    expect(() =>
      metaFromArgs('2026-2', 'Bahar', get({ kayit: '2027-01-18,2027-01-22', 'kayit-saat': '10' }), now),
    ).toThrow(/--kayit-saat/);
    expect(() => metaFromArgs('2026-2', 'Bahar', get({ 'kayit-saat': '10:00' }), now)).toThrow(/--kayit/);
  });
});

describe('I2 kayıt günü penceresi açıkken ok tuşları programı değiştirmez', () => {
  it('aria-modal pencere varken ← / → yok sayılır', () => {
    const onIndex = vi.fn();
    render(
      <>
        <Results result={result} courses={[A]} index={1} onIndex={onIndex} />
        <div role="dialog" aria-modal="true">
          <button type="button">Kapat</button>
        </div>
      </>,
    );
    fireEvent.keyDown(screen.getByRole('button', { name: 'Kapat' }), { key: 'ArrowRight' });
    expect(onIndex).not.toHaveBeenCalled();
  });
});

describe('I3 QR linki gösterilen programı aynen açar', () => {
  it("paylaşılan durumda programın section'ları sabitli", () => {
    const st = lockedShareState(
      {
        termId: 'demo',
        cart: [{ courseCode: 'AA 101', required: true, allowCrossLab: false }],
        prefs: useStore.getState().prefs,
      },
      sched(2).options,
    );
    expect(st.cart[0]!.pinnedSectionIds).toEqual(['AA 101.03']);
  });
});

describe('M4 ay adına göre yönelme eki', () => {
  it("Eylül'e, Ekim'e, Ocak'a", () => {
    expect(countdownText({ start: '2026-09-14', end: '2026-09-18' }, new Date(2026, 8, 14))).toBe(
      "Ders kaydı bugün başladı (18 Eylül'e kadar).",
    );
    expect(countdownText({ start: '2026-10-05', end: '2026-10-09' }, new Date(2026, 9, 6))).toBe(
      "Ders kaydı sürüyor (9 Ekim'e kadar).",
    );
    expect(countdownText({ start: '2027-01-18', end: '2027-01-22' }, new Date(2027, 0, 19))).toBe(
      "Ders kaydı sürüyor (22 Ocak'a kadar).",
    );
  });
});

describe('M5 pencere odağı', () => {
  it('yeniden çizimde odağı çalmaz; kapanınca odak önceki düğmeye döner; arka plan inert', async () => {
    const opener = document.createElement('button');
    opener.textContent = 'Kayıt günü modu';
    document.body.appendChild(opener);
    opener.focus();
    const props = {
      schedule: sched(0),
      schedules: [sched(0)],
      courses: [A],
      termId: 't',
      termLabel: 'x',
      shareUrl: 'https://x',
    };
    const { rerender, unmount } = render(<RegistrationMode {...props} onClose={() => {}} />);
    expect(screen.getByRole('button', { name: 'Kapat' })).toHaveFocus();
    const copy = screen.getByRole('button', { name: 'Tümünü kopyala' });
    copy.focus();
    rerender(<RegistrationMode {...props} onClose={() => {}} />); // yeni onClose fonksiyonu
    expect(copy).toHaveFocus();
    expect(opener.inert).toBe(true);
    unmount();
    expect(opener.inert).toBe(false);
    expect(opener).toHaveFocus();
    opener.remove();
  });
});

describe('M8 karşılaştırma: "yalnız bu programda" 3 sütunda doğru', () => {
  it('iki favoride ortak olan section "yalnız" sayılmaz', () => {
    const B = mk('BB 101', [
      ['01', 3, 9],
      ['02', 3, 10],
    ]);
    const s = (a: number, b: number) => ({
      options: [buildOptions(A)[a]!, buildOptions(B)[b]!],
      droppedCourses: [],
      conflictSlots: [],
      score: 0,
    });
    render(
      <Compare
        schedules={[s(0, 0), s(0, 1), s(1, 1)]}
        courses={[A, B]}
        onClose={() => {}}
        onPick={() => {}}
      />,
    );
    const row = within(screen.getByRole('table')).getByRole('row', { name: /Yalnız bu programda/ });
    const cells = within(row)
      .getAllByRole('cell')
      .map((c) => c.textContent);
    expect(cells).toEqual(['BB 101.01', '—', 'AA 101.02']);
  });
});

describe('M6/M7/M9 App', () => {
  const term = {
    id: '2026-2',
    label: 'Bahar',
    updatedAt: '2026-12-05',
    courses: [A, mk('BB 101', [['01', 3, 9]])],
  };
  const term2 = { ...term, id: '2026-3', label: 'Yaz' };
  beforeEach(() => {
    useStore.getState().reset();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const u = String(url);
      const body = u.endsWith('terms.json')
        ? [
            { id: term.id, label: term.label, updatedAt: term.updatedAt },
            { id: term2.id, label: term2.label, updatedAt: term2.updatedAt },
          ]
        : u.includes('2026-3')
          ? term2
          : term;
      return new Response(JSON.stringify(body));
    });
  });
  const ready = async () => {
    const App = (await import('./App.tsx')).default;
    render(<App />);
    await waitFor(() => expect(useStore.getState().termId).toBe('2026-2'));
    await screen.findByText(/Ders durumunu yapıştır/, undefined, { timeout: 5000 });
  };

  it('M6 dönem değişince "Geri al" eski dönemin sepetini yazmaz', async () => {
    await ready();
    act(() => useStore.getState().addCourse('AA 101'));
    await userEvent.click(await screen.findByRole('button', { name: 'AA 101 dersini çıkar' }));
    expect(screen.getByRole('button', { name: 'Geri al' })).toBeInTheDocument();
    act(() => useStore.getState().setTerm('2026-3'));
    expect(screen.queryByRole('button', { name: 'Geri al' })).toBeNull();
  });

  it('M7 elle sabitlenen tek section "Bu programı kilitle"yi kaldırmaz; kilit yalnız kendi sabitlerini açar', async () => {
    await ready();
    act(() => {
      useStore.getState().addCourse('AA 101');
      useStore.getState().addCourse('BB 101');
      useStore.getState().pinSection('BB 101', 'BB 101.01');
    });
    expect(
      await screen.findByRole('button', { name: 'Bu programı kilitle' }, { timeout: 5000 }),
    ).toBeInTheDocument();
  });

  it('M9 son favori kaldırılınca "yalnız favoriler" kapanır', async () => {
    await ready();
    act(() => useStore.getState().addCourse('AA 101'));
    const fav = await screen.findByRole('button', { name: /Favori/ }, { timeout: 5000 });
    await userEvent.click(fav);
    await userEvent.click(screen.getByLabelText(/Yalnız favoriler/));
    await userEvent.click(screen.getByRole('button', { name: /Favori/ }));
    await waitFor(() => expect(screen.queryByLabelText(/Yalnız favoriler/)).toBeNull());
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
  });
});

void decodeState;
