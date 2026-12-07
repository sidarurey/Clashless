import { render, screen, within } from '@testing-library/react';
import { CMPE351, course, sec } from '../test-data/courses.ts';
import { buildOptions } from '../solver/options.ts';
import { WeeklyGrid } from './WeeklyGrid.tsx';

const opt = (code: string) => buildOptions(CMPE351).find((o) => o.sectionIds[0] === code)!;

describe('WeeklyGrid', () => {
  it('şubeyi doğru gün sütunu ve saat satırına koyar', () => {
    render(<WeeklyGrid options={[opt('CMPE 351.02')]} courses={[CMPE351]} />);
    const cell = screen.getByTestId('cell-4-9');
    expect(within(cell).getByText('CMPE 351.02')).toBeInTheDocument();
    expect(within(cell).getByText('S-E1 305')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Cuma' })).toBeInTheDocument();
    expect(screen.getByRole('rowheader', { name: '09:00' })).toBeInTheDocument();
  });

  it('çakışan hücreyi işaretler', () => {
    render(
      <WeeklyGrid
        options={[opt('CMPE 351.02')]}
        courses={[CMPE351]}
        conflictSlots={[{ day: 4, hour: 10, courses: ['CMPE 351', 'X 1'] }]}
      />,
    );
    expect(screen.getByTestId('cell-4-10')).toHaveAttribute('data-conflict', 'true');
    expect(screen.getByTestId('cell-4-9')).toHaveAttribute('data-conflict', 'false');
  });

  it('saatsiz şubeyi Online satırında gösterir', () => {
    const online = course('ON 101', [sec('ON 101', '01', [])]);
    render(<WeeklyGrid options={buildOptions(online)} courses={[online]} />);
    expect(within(screen.getByTestId('online-row')).getByText('ON 101.01')).toBeInTheDocument();
  });

  it('boş programda tabloyu yine çizer', () => {
    render(<WeeklyGrid options={[]} courses={[]} />);
    expect(screen.getByRole('table', { name: 'Haftalık ders programı' })).toBeInTheDocument();
    // G-112: her başlık hücresinin kapsamı belli
    for (const th of document.querySelectorAll('th')) expect(th).toHaveAttribute('scope');
  });

  it('birden çok saat süren dersin bloğunda saat aralığı, ders adı ve tür yazar; tek saatlik blok kısa kalır', () => {
    const named = { ...CMPE351, name: 'Veritabanı Sistemleri' };
    render(<WeeklyGrid options={[opt('CMPE 351.02')]} courses={[named]} />);
    const long = within(screen.getByTestId('cell-4-9')).getByRole('button', { name: /CMPE 351\.02/ });
    expect(long).toHaveTextContent('09:00–12:00');
    expect(long).toHaveTextContent('Veritabanı Sistemleri');
    expect(long).toHaveTextContent('teori');
    // Lab (Çarşamba 11–12) iki saat: o da ayrıntılı
    const lab = within(screen.getByTestId('cell-2-11')).getByRole('button', { name: /CMPE 351\.02\/0201/ });
    expect(lab).toHaveTextContent('11:00–13:00');
    expect(lab).toHaveTextContent('lab');
  });

  it('tek saatlik blokta ek ayrıntı yok', () => {
    const one = course('AA 101', [sec('AA 101', '01', [[0, [9]]])]);
    render(<WeeklyGrid options={buildOptions(one)} courses={[{ ...one, name: 'Deneme' }]} />);
    const block = within(screen.getByTestId('cell-0-9')).getByRole('button', { name: /AA 101\.01/ });
    expect(block).not.toHaveTextContent('Deneme');
  });

  it('ardışık saatlerdeki ders tek hücrede, süresi kadar satır kaplar; altında süre yazar', () => {
    render(
      <WeeklyGrid options={[opt('CMPE 351.02')]} courses={[{ ...CMPE351, name: 'Veritabanı Sistemleri' }]} />,
    );
    const cell = screen.getByTestId('cell-4-9');
    expect(cell).toHaveAttribute('rowspan', '3');
    expect(screen.queryByTestId('cell-4-10')).toBeNull();
    expect(screen.queryByTestId('cell-4-11')).toBeNull();
    expect(within(cell).getAllByRole('button')).toHaveLength(1);
    expect(within(cell).getByRole('button')).toHaveTextContent('3 saat');
  });
});
