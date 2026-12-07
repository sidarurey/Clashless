import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Term } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { MyStatus } from './MyStatus.tsx';

const diff = (overall: number) => ({ overall, components: [], workloadScore: 5, tags: [] });
const c = (code: string, d?: number) => ({
  ...course(code, [sec(code, '01', [[0, [9]]])]),
  name: code,
  ...(d ? { difficulty: diff(d) } : {}),
});
const term: Term = {
  id: '2026-2',
  label: 'Bahar',
  updatedAt: 'x',
  courses: [c('CMPE 305', 7.5), c('CMPE 343', 3.2), c('CMPE 353', 4), c('CMPE 302', 6), c('CMPE 312', 5)],
  electiveLists: [{ name: 'CMPE Bölüm Listesi', codes: ['CMPE 305', 'CMPE 343', 'CMPE 353'] }],
};
const text =
  '2. YIL / GÜZ\nAA 201\t5\t2025/Güz\tAA 201\tB\t\t\n2. YIL / BAHAR\nCMPE 302\t5\t\t\t\t\t\nCMPE 312\t5\t\t\t\t\t\nCMPE Bölüm Listesi\t5\t\t\t\t\t\n';
const props = { term, text, remember: false, inCart: new Set<string>(), onLoad: () => {}, onClear: () => {} };

describe('öneriler: sığma ve ön koşul', () => {
  it('programa sığan seçmeliler önce (kendi içinde kolaydan zora); en kolay işareti sığan ilk derste', () => {
    const fits = (code: string) => code !== 'CMPE 343';
    render(<MyStatus {...props} onAdd={() => {}} fits={fits} />);
    const slot = screen.getByText('CMPE Bölüm Listesi (5 kr)').closest('li')!;
    const labels = within(slot)
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual([
      'CMPE 353 ekle, zorluk 4/10, programına sığar',
      'CMPE 305 ekle, zorluk 7.5/10, programına sığar',
      'CMPE 343 ekle, zorluk 3.2/10, programınla çakışır',
    ]);
    expect(within(slot).getByText('en kolay').previousElementSibling).toHaveAttribute(
      'aria-label',
      expect.stringMatching(/^CMPE 353/),
    );
  });

  it('"Hepsini ekle" ön koşulu eksik dersleri atlar ve söyler', async () => {
    const onAdd = vi.fn();
    const warnFor = (code: string) =>
      code === 'CMPE 312' ? 'Ön koşul CMPE 211 ders durumunda görünmüyor' : null;
    render(<MyStatus {...props} onAdd={onAdd} warnFor={warnFor} />);
    await userEvent.click(screen.getByRole('button', { name: 'Önerilenlerle program kur (1 ders)' }));
    expect(onAdd.mock.calls).toEqual([['CMPE 302', true]]);
    expect(screen.getByText(/CMPE 312 ön koşulu eksik göründüğü için eklenmedi/)).toBeInTheDocument();
  });
});
