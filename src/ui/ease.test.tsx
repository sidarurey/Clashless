// "En iyi programa en kolay ulaşma" özellikleri.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Term } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { CourseSearch } from './CourseSearch.tsx';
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
  courses: [c('CMPE 305', 7.5), c('CMPE 343', 3.2), c('CMPE 353'), c('CMPE 302', 6), c('CMPE 312', 5)],
  electiveLists: [{ name: 'CMPE Bölüm Listesi', codes: ['CMPE 305', 'CMPE 343', 'CMPE 353'] }],
};
const text =
  '2. YIL / GÜZ\nAA 201\t5\t2025/Güz\tAA 201\tB\t\t\n2. YIL / BAHAR\nCMPE 302\t5\t\t\t\t\t\nCMPE 312\t5\t\t\t\t\t\nCMPE Bölüm Listesi\t5\t\t\t\t\t\n';
const props = { term, text, remember: false, inCart: new Set<string>(), onLoad: () => {}, onClear: () => {} };

describe('kolay seçmeli ve hızlı kurulum', () => {
  it('seçmeli önerileri kolaydan zora, puansızlar sonda; en kolay işaretli', () => {
    render(<MyStatus {...props} onAdd={() => {}} />);
    const slot = screen.getByText('CMPE Bölüm Listesi (5 kr)').closest('li')!;
    const labels = within(slot)
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label')?.split(',')[0]);
    expect(labels).toEqual(['CMPE 343 ekle', 'CMPE 305 ekle', 'CMPE 353 ekle']);
    expect(within(slot).getByText('en kolay')).toBeInTheDocument();
  });

  it('müfredat önerilerinin hepsini tek tıkla ekler', async () => {
    const onAdd = vi.fn();
    render(<MyStatus {...props} onAdd={onAdd} />);
    await userEvent.click(screen.getByRole('button', { name: 'Önerilenlerle program kur (2 ders)' }));
    expect(onAdd.mock.calls).toEqual([
      ['CMPE 302', true],
      ['CMPE 312', true],
    ]);
  });

  it('aramada kolaydan zora sıralama', async () => {
    render(<CourseSearch courses={term.courses} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Kolaydan zora sırala' }));
    const names = screen.getAllByRole('button').map((b) => b.textContent?.slice(0, 8));
    expect(names.slice(0, 4)).toEqual(['CMPE 343', 'CMPE 312', 'CMPE 302', 'CMPE 305']);
  });
});
