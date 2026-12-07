// C grubu: kayıt günü modu, geri sayım, alternatif section'lar, QR.
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Course } from '../data/schema.ts';
import { buildOptions } from '../solver/options.ts';
import { alternativesFor } from '../solver/stats.ts';
import { countdownText } from './registration.ts';
import { RegistrationMode } from './RegistrationMode.tsx';
import { QrCode } from './QrCode.tsx';

const c = (code: string, secs: [string, 0 | 1 | 2, number][]): Course => ({
  code,
  name: `${code} adı`,
  sourceUrl: '',
  sections: secs.map(([s, day, h]) => ({
    id: `${code}.${s}`,
    code: s,
    parent: null,
    online: false,
    sessions: [{ day, hours: [h], room: 'R', instructors: [] }],
  })),
});
const A = c('AA 101', [
  ['01', 0, 9],
  ['02', 1, 9],
]);
const B = c('BB 101', [['01', 2, 9]]);
const sched = (a: number) => ({
  options: [buildOptions(A)[a]!, buildOptions(B)[0]!],
  droppedCourses: [],
  conflictSlots: [],
  score: a,
});

describe('alternativesFor', () => {
  it("diğer dersler aynı kalırken bu dersin olabilecek diğer section'ları", () => {
    const alt = alternativesFor(sched(0), [sched(0), sched(1)]);
    expect(alt.get('AA 101')).toEqual([['AA 101.02']]);
    expect(alt.get('BB 101')).toEqual([]);
  });
});

describe('countdownText', () => {
  const reg = { start: '2027-01-18', end: '2027-01-22' };
  it('önce: kaç gün kaldı', () => {
    expect(countdownText(reg, new Date('2027-01-08T10:00:00'))).toBe(
      'Ders kaydına 10 gün kaldı (18–22 Ocak).',
    );
  });
  it('sırasında: bugün / son gün', () => {
    expect(countdownText(reg, new Date('2027-01-18T10:00:00'))).toBe(
      "Ders kaydı bugün başladı (22 Ocak'a kadar).",
    );
    expect(countdownText(reg, new Date('2027-01-22T10:00:00'))).toBe('Ders kaydında bugün son gün.');
  });
  it('sonra: yok', () => {
    expect(countdownText(reg, new Date('2027-01-23T10:00:00'))).toBeNull();
  });
  it('açılış saatli (G-009): önce, yarın, ilk gün saatten önce ve sonra', () => {
    const timed = { ...reg, startTime: '10:00' };
    expect(countdownText(timed, new Date('2027-01-08T09:00:00'))).toBe(
      'Ders kaydına 10 gün kaldı (18–22 Ocak, açılış 10:00).',
    );
    expect(countdownText(timed, new Date('2027-01-17T09:00:00'))).toBe(
      'Ders kaydı yarın başlıyor (18–22 Ocak, açılış 10:00).',
    );
    expect(countdownText(timed, new Date('2027-01-18T09:59:00'))).toBe(
      'Ders kaydı bugün başlıyor (açılış 10:00).',
    );
    expect(countdownText(timed, new Date('2027-01-18T10:00:00'))).toBe(
      "Ders kaydı bugün başladı (22 Ocak'a kadar).",
    );
  });
});

describe('RegistrationMode', () => {
  it('her dersin section kodları büyük ve tek tek kopyalanır; dolarsa alternatifi yazar; Esc kapatır', async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const onClose = vi.fn();
    render(
      <RegistrationMode
        schedule={sched(0)}
        schedules={[sched(0), sched(1)]}
        courses={[A, B]}
        termId="t"
        termLabel="Bahar"
        shareUrl="https://x/#p=abc"
        onClose={onClose}
      />,
    );
    const dlg = screen.getByRole('dialog', { name: 'Kayıt günü' });
    const row = within(dlg).getByRole('listitem', { name: 'AA 101' });
    expect(row).toHaveTextContent('Dolarsa: 02');
    await user.click(within(row).getByRole('button', { name: 'AA 101 kodunu kopyala' }));
    expect(write).toHaveBeenCalledWith('AA 101');
    await user.click(within(dlg).getByRole('button', { name: 'Tümünü kopyala' }));
    expect(write).toHaveBeenLastCalledWith('AA 101 — 01\nBB 101 — 01');
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});

describe('QrCode', () => {
  it('metni QR olarak SVG çizer', async () => {
    render(<QrCode text="https://clashless.vercel.app/#p=abc" label="Telefona aktar" />);
    await waitFor(() =>
      expect(screen.getByRole('img', { name: 'Telefona aktar' }).querySelector('path')).not.toBeNull(),
    );
  });
});

describe('RegistrationMode: SIS sırası', () => {
  it('önce alttan, sonra dönem dersleri (paket), en son seçmeliler', () => {
    const C = c('CC 101', [['01', 2, 11]]);
    const s = {
      options: [buildOptions(B)[0]!, buildOptions(A)[0]!, buildOptions(C)[0]!],
      droppedCourses: [],
      conflictSlots: [],
      score: 0,
    };
    render(
      <RegistrationMode
        schedule={s}
        schedules={[s]}
        courses={[A, B, C]}
        termId="t"
        termLabel="Bahar"
        shareUrl="https://x"
        onClose={() => {}}
        retakes={new Set(['AA 101'])}
        electives={new Set(['CC 101'])}
      />,
    );
    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual([
      '1. Önce alttan dersler',
      '2. Sonra dönem dersleri (paket)',
      '3. En son seçmeliler',
    ]);
    const order = screen
      .getAllByRole('listitem')
      .map((li) => li.getAttribute('aria-label'))
      .filter(Boolean);
    expect(order).toEqual(['AA 101', 'BB 101', 'CC 101']);
  });
});
