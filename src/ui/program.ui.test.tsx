import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Term } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { MyStatus } from './MyStatus.tsx';

const term: Term = {
  id: 'demo',
  label: 'x',
  updatedAt: 'x',
  courses: ['CMPE 212', 'CMPE 341', 'MATH 202'].map((c) => course(c, [sec(c, '01', [[0, [9]]])])),
  electiveLists: [{ name: 'CMPE Fakülte Listesi', codes: ['CMPE 341'] }],
  programs: [
    {
      id: 'cmpe',
      name: 'Bilgisayar Mühendisliği',
      semesters: [
        { year: 1, semester: 'GÜZ', items: [{ item: 'MATH 101', credits: 7 }] },
        {
          year: 2,
          semester: 'BAHAR',
          items: [
            { item: 'CMPE 212', credits: 6 },
            { item: 'MATH 202', credits: 7 },
            { item: 'CMPE Fakülte Listesi', credits: 6 },
          ],
        },
      ],
    },
  ],
};
const base = {
  term,
  text: '',
  remember: false,
  inCart: new Set<string>(),
  onLoad: () => {},
  onClear: () => {},
  onAdd: () => {},
};

describe('Bölümünü seç', () => {
  it('bölüm ve dönem seçilince o dönemin önerileri gelir', async () => {
    const onProgram = vi.fn();
    render(<MyStatus {...base} onProgram={onProgram} />);
    await userEvent.click(screen.getByText('Ders durumumu ekle (isteğe bağlı)'));
    await userEvent.selectOptions(screen.getByLabelText('Bölümün'), 'cmpe');
    await userEvent.selectOptions(screen.getByLabelText('Kaydolacağın dönem'), '2-BAHAR');
    await userEvent.click(screen.getByRole('button', { name: 'Önerileri göster' }));
    expect(onProgram).toHaveBeenCalledWith({ programId: 'cmpe', year: 2, semester: 'BAHAR' });
  });

  it('bölüm arama kutusu listeyi süzer (G-071)', async () => {
    const t: Term = {
      ...term,
      programs: [...term.programs!, { ...term.programs![0]!, id: 'econ', name: 'Ekonomi' }],
    };
    render(<MyStatus {...base} term={t} onProgram={vi.fn()} />);
    await userEvent.click(screen.getByText('Ders durumumu ekle (isteğe bağlı)'));
    const select = screen.getByLabelText('Bölümün');
    expect(select.querySelectorAll('option')).toHaveLength(3);
    await userEvent.type(screen.getByLabelText('Bölüm ara'), 'bilgisayar');
    const names = [...select.querySelectorAll('option')].map((o) => o.textContent);
    expect(names).toEqual(['Seç…', 'Bilgisayar Mühendisliği']);
  });

  it('fakülte bilgisi varsa bölümler optgroup ile gruplanır (G-072)', async () => {
    const t: Term = {
      ...term,
      programs: [
        { ...term.programs![0]!, faculty: 'Mühendislik' },
        { ...term.programs![0]!, id: 'econ', name: 'Ekonomi', faculty: 'İİBF' },
      ],
    };
    render(<MyStatus {...base} term={t} onProgram={vi.fn()} />);
    await userEvent.click(screen.getByText('Ders durumumu ekle (isteğe bağlı)'));
    const groups = [...screen.getByLabelText('Bölümün').querySelectorAll('optgroup')].map((g) => g.label);
    expect(groups).toEqual(['İİBF', 'Mühendislik']);
  });

  it('seçim varken o dönemin zorunluları ve seçmelileri listelenir; ders durumu yapıştırma önerilir', async () => {
    const onProgram = vi.fn();
    render(
      <MyStatus
        {...base}
        onProgram={onProgram}
        programChoice={{ programId: 'cmpe', year: 2, semester: 'BAHAR' }}
      />,
    );
    expect(
      screen.getByRole('heading', { name: /Bilgisayar Mühendisliği · 2\. yıl Bahar/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^CMPE 212 ekle/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^CMPE 341 ekle/ })).toBeInTheDocument();
    expect(screen.getByText(/geçtiğin dersler gizlenmez/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Bölüm seçimini değiştir' }));
    expect(onProgram).toHaveBeenCalledWith(null);
  });

  it('bölüm verisi yoksa seçim kutusu görünmez', async () => {
    render(<MyStatus {...base} term={{ ...term, programs: undefined }} />);
    await userEvent.click(screen.getByText('Ders durumumu ekle (isteğe bağlı)'));
    expect(screen.queryByLabelText('Bölümün')).toBeNull();
  });
});

describe('dönem seçimi bölüme bağlı', () => {
  it('bölüm seçilmeden dönem kutusu kapalı; seçilince o bölümün dönemleri gelir, bölüm değişince sıfırlanır', async () => {
    const two = {
      id: 'onlisans',
      name: 'Bilgisayar Programcılığı',
      semesters: [1, 2].flatMap((year) =>
        (['GÜZ', 'BAHAR'] as const).map((semester) => ({ year, semester, items: [] })),
      ),
    };
    render(
      <MyStatus {...base} term={{ ...term, programs: [...term.programs!, two] }} onProgram={() => {}} />,
    );
    await userEvent.click(screen.getByText('Ders durumumu ekle (isteğe bağlı)'));
    const sem = screen.getByLabelText('Kaydolacağın dönem');
    expect(sem).toBeDisabled();
    await userEvent.selectOptions(screen.getByLabelText('Bölümün'), 'onlisans');
    expect(sem).toBeEnabled();
    expect([...(sem as HTMLSelectElement).options].map((o) => o.textContent)).toEqual([
      'Seç…',
      '1. yıl Güz',
      '1. yıl Bahar',
      '2. yıl Güz',
      '2. yıl Bahar',
    ]);
    await userEvent.selectOptions(sem, '2-BAHAR');
    await userEvent.selectOptions(screen.getByLabelText('Bölümün'), 'cmpe');
    expect((sem as HTMLSelectElement).value).toBe('');
  });
});
