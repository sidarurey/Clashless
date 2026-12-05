// Kayıt günü ilerlemesi: SIS'te eklenen dersleri işaretle. Cihazda kalıcı, dönem başına, ders başına.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Course } from '../data/schema.ts';
import { buildOptions } from '../solver/options.ts';
import type { Schedule } from '../solver/solve.ts';
import { RegistrationMode } from './RegistrationMode.tsx';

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
]);
const B = mk('BB 101', [['01', 2, 9]]);
const sched = (a: number): Schedule => ({
  options: [buildOptions(A)[a]!, buildOptions(B)[0]!],
  droppedCourses: [],
  conflictSlots: [],
  score: a,
});
const mode = (s: Schedule, termId = '2026-2') => (
  <RegistrationMode
    schedule={s}
    schedules={[s]}
    courses={[A, B]}
    termId={termId}
    termLabel="Bahar"
    shareUrl="https://x"
    onClose={() => {}}
  />
);
const box = (code: string) => screen.getByRole('checkbox', { name: `${code} SIS'te eklendi` });

describe('kayıt ilerlemesi', () => {
  beforeEach(() => localStorage.clear());

  it('işaretler sayılır ve sayfa kapanıp açılınca (sekme kapansa da) kalır; sıfırlanabilir', async () => {
    const first = render(mode(sched(0)));
    expect(screen.getByText('Kayıt ilerlemesi: 0 / 2 ders')).toBeInTheDocument();
    await userEvent.click(box('AA 101'));
    expect(screen.getByText('Kayıt ilerlemesi: 1 / 2 ders')).toBeInTheDocument();
    first.unmount();
    render(mode(sched(0)));
    expect(box('AA 101')).toBeChecked();
    await userEvent.click(screen.getByRole('button', { name: 'İşaretleri sıfırla' }));
    expect(box('AA 101')).not.toBeChecked();
  });

  it('bir section dolup yedeğe geçilince diğer derslerin işaretleri silinmez; değişen ders uyarılır', async () => {
    const view = render(mode(sched(0)));
    await userEvent.click(box('AA 101'));
    await userEvent.click(box('BB 101'));
    view.rerender(mode(sched(1))); // AA 101: 01 → 02
    expect(box('BB 101')).toBeChecked();
    expect(box('AA 101')).toBeChecked();
    const row = screen.getByRole('listitem', { name: 'AA 101' });
    expect(within(row).getByText(/SIS'te 01 ile işaretledin; bu programda 02/)).toBeInTheDocument();
    expect(screen.getByText('Kayıt ilerlemesi: 2 / 2 ders')).toBeInTheDocument();
  });

  it('dönemler birbirine karışmaz', async () => {
    const view = render(mode(sched(0), '2026-2'));
    await userEvent.click(box('AA 101'));
    view.rerender(mode(sched(0), '2027-1'));
    expect(box('AA 101')).not.toBeChecked();
  });

  it('tarayıcı depolaması kapalıysa da çalışır (yalnız kalıcı olmaz)', async () => {
    const set = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('kapalı');
    });
    render(mode(sched(0)));
    await userEvent.click(box('AA 101'));
    expect(box('AA 101')).toBeChecked();
    set.mockRestore();
  });
});
