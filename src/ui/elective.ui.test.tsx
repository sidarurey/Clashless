import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Term } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { MyStatus } from './MyStatus.tsx';

const c = (code: string) => course(code, [sec(code, '01', [[0, [9]]])]);
const term: Term = {
  id: '2026-2',
  label: 'Bahar',
  updatedAt: 'x',
  courses: ['CMPE 341', 'CMPE 352', 'CMPE 361', 'SPAN 101', 'GER 101'].map(c),
  electiveLists: [{ name: 'CMPE Fakülte Listesi', codes: ['CMPE 341', 'CMPE 352', 'CMPE 361'] }],
};
const text = [
  '2. YIL / GÜZ',
  'CMPE Fakülte Listesi\t6\t2026/Güz\tCMPE 352\tF\t\t',
  'Tüm Seçmeli Dersler Listesi\t5\t2026/Güz\tSPAN 101\tD\t\t',
].join('\n');
const base = { term, text, remember: false, onLoad: () => {}, onClear: () => {}, onAdd: () => {} };

describe('seçmeli boşlukları arayüzü', () => {
  it('kalınan seçmeli için açıklama; boşluk dolunca diğerleri "ile değiştir" olur', async () => {
    const onSwap = vi.fn();
    render(<MyStatus {...base} inCart={new Set(['CMPE 341'])} onSwap={onSwap} />);
    const slot = screen.getByText('CMPE Fakülte Listesi (6 kr)').closest('li')!;
    expect(slot).toHaveTextContent(
      /CMPE 352 dersinden kaldın; aynısını ya da listeden başka bir dersi seçebilirsin/,
    );
    expect(slot).toHaveTextContent('CMPE 341 bu boşluğu dolduruyor');
    expect(within(slot).queryByRole('button', { name: /^CMPE 361 ekle/ })).toBeNull();
    await userEvent.click(within(slot).getByRole('button', { name: /CMPE 361 ile değiştir/ }));
    expect(onSwap).toHaveBeenCalledWith('CMPE 341', 'CMPE 361');
  });

  it('düşük notla geçilen seçmeli: not yükseltme bölümü (isteğe bağlı)', () => {
    render(<MyStatus {...base} inCart={new Set()} />);
    const sec2 = screen.getByRole('heading', {
      name: 'Not yükseltmek istersen (isteğe bağlı)',
    }).parentElement!;
    expect(sec2).toHaveTextContent(/SPAN 101 \(D\)/);
    expect(within(sec2).getByRole('button', { name: /^GER 101 ekle/ })).toBeInTheDocument();
  });
});
