import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Term } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { MyStatus } from './MyStatus.tsx';

const sample = readFileSync(resolve(process.cwd(), 'src/student/fixtures/mufredat-ornek.txt'), 'utf8');
const c = (code: string) => course(code, [sec(code, '01', [[0, [9]]])]);
const term: Term = {
  id: '2026-2',
  label: 'Bahar',
  updatedAt: '2026-12-04',
  courses: ['MATH 102', 'CMPE 305', 'CMPE 343'].map(c),
  electiveLists: [{ name: 'CMPE Bölüm Listesi', codes: ['CMPE 305', 'CMPE 343'] }],
};

function setup(text = '') {
  const props = {
    term,
    text,
    remember: false,
    inCart: new Set<string>(),
    onLoad: vi.fn(),
    onClear: vi.fn(),
    onAdd: vi.fn(),
  };
  render(<MyStatus {...props} />);
  return props;
}

describe('MyStatus', () => {
  it('yapıştırılan metni yükler, alttan dersleri otomatik ekler', async () => {
    const p = setup();
    fireEvent.change(screen.getByLabelText(/Mevcut Müfredat/), { target: { value: sample } });
    await userEvent.click(screen.getByRole('button', { name: 'Ders durumumu yükle' }));
    expect(p.onLoad).toHaveBeenCalledWith(sample, false);
    expect(p.onAdd).toHaveBeenCalledWith('MATH 102', true);
  });

  it('yüklüyken özet ve seçmeli boşluklarını gösterir', () => {
    setup(sample);
    expect(screen.getByText(/1 ders alttan/)).toBeInTheDocument();
    expect(screen.getByText('CMPE Bölüm Listesi (5 kr)')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'CMPE 305 ekle' }).length).toBeGreaterThan(0);
  });

  it('boşluğu dolduran dersin kredisi azsa uyarır (G-070)', () => {
    const t: Term = {
      ...term,
      courses: term.courses.map((x) => (x.code === 'CMPE 305' ? { ...x, ects: 3 } : { ...x, ects: 5 })),
    };
    render(
      <MyStatus
        term={t}
        text={sample}
        remember={false}
        inCart={new Set(['CMPE 305'])}
        onLoad={vi.fn()}
        onClear={vi.fn()}
        onAdd={vi.fn()}
      />,
    );
    expect(screen.getByTestId('credit-mismatch')).toHaveTextContent('Boşluk 5 kr, CMPE 305 3 kr');
  });

  it('önerilenlerin toplam AKTS değerini gösterir (G-073)', () => {
    const t: Term = { ...term, courses: term.courses.map((x) => ({ ...x, ects: 6 })) };
    render(
      <MyStatus
        term={t}
        text={sample}
        remember={false}
        inCart={new Set()}
        onLoad={vi.fn()}
        onClear={vi.fn()}
        onAdd={vi.fn()}
      />,
    );
    expect(screen.getByTestId('suggested-ects')).toHaveTextContent(/Önerilenlerin toplamı ≈ \d+ AKTS/);
  });

  it('programa sığan en kolay 3 seçmeliyi tek satırda yazar (G-080)', () => {
    const t: Term = {
      ...term,
      courses: term.courses.map((x, i) => ({ ...x, difficulty: { overall: 3 + i } }) as typeof x),
    };
    render(
      <MyStatus
        term={t}
        text={sample}
        remember={false}
        inCart={new Set()}
        onLoad={vi.fn()}
        onClear={vi.fn()}
        onAdd={vi.fn()}
      />,
    );
    expect(screen.getByTestId('top-easy')).toHaveTextContent(/en kolay \d seçmeli: CMPE 305 \(4\/10\)/);
  });

  it('200 KB üstü yapıştırmayı açıklamayla reddeder (G-162)', async () => {
    const p = setup();
    fireEvent.change(screen.getByLabelText(/Mevcut Müfredat/), { target: { value: 'x'.repeat(205 * 1024) } });
    await userEvent.click(screen.getByRole('button', { name: 'Ders durumumu yükle' }));
    expect(screen.getByText(/çok uzun .*sınır 200 KB/)).toBeInTheDocument();
    expect(p.onLoad).not.toHaveBeenCalled();
  });

  it('yapıştırınca tanınan satırları önceden söyler (K-095)', () => {
    setup();
    fireEvent.change(screen.getByLabelText(/Mevcut Müfredat/), { target: { value: sample } });
    expect(screen.getByTestId('paste-preview')).toHaveTextContent(
      /\d+ müfredat satırı tanındı \(\d+ ders, \d+ seçmeli kalemi\)/,
    );
    fireEvent.change(screen.getByLabelText(/Mevcut Müfredat/), { target: { value: 'merhaba' } });
    expect(screen.getByTestId('paste-preview')).toHaveTextContent('Henüz müfredat satırı tanınmadı.');
  });

  it('kalan krediyi yazar (K-025)', () => {
    setup(sample);
    expect(screen.getByTestId('credits-left')).toHaveTextContent(/^Kalan: \d+(\.\d)? kredi/);
  });

  it('seçmeli hakları haritası: dolan ve boş kalemler (K-029)', () => {
    render(
      <MyStatus
        term={term}
        text={sample}
        remember={false}
        inCart={new Set(['CMPE 305'])}
        onLoad={vi.fn()}
        onClear={vi.fn()}
        onAdd={vi.fn()}
      />,
    );
    expect(screen.getByTestId('slot-map')).toHaveTextContent('CMPE Bölüm Listesi → CMPE 305');
  });

  it('seçmeli çipinde kodun altında ders adı görünür (G-068)', () => {
    setup(sample);
    const chip = screen.getAllByRole('button', { name: 'CMPE 305 ekle' })[0]!;
    const name = chip.querySelector('.chip-name');
    expect(name).toHaveTextContent(term.courses[1]!.name);
    expect(name).toHaveAttribute('title', term.courses[1]!.name);
  });

  it('verilerimi sil', async () => {
    const p = setup(sample);
    await userEvent.click(screen.getByRole('button', { name: 'Verilerimi sil' }));
    expect(p.onClear).toHaveBeenCalled();
  });

  it('tanınmayan metinde açıklayıcı hata', async () => {
    const p = setup();
    fireEvent.change(screen.getByLabelText(/Mevcut Müfredat/), { target: { value: 'alakasız metin' } });
    await userEvent.click(screen.getByRole('button', { name: 'Ders durumumu yükle' }));
    expect(p.onLoad).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Müfredat satırı bulunamadı');
  });

  it('ders durumu tablosu: satırlar dönem, ders, not ve durumla açılır', async () => {
    setup(sample);
    await userEvent.click(screen.getByText(/^Ders durumu tablosu \(/));
    const table = screen.getByRole('table', { name: 'Ders durumu tablosu' });
    const math = Array.from(table.querySelectorAll('tbody tr')).find((tr) =>
      tr.textContent?.includes('MATH 102'),
    );
    expect(math?.textContent).toMatch(/Alttan/);
    expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual([
      'Dönem',
      'Ders',
      'Not',
      'Durum',
    ]);
  });
});
