// B grubu: sıralama, favori, karşılaştırma, kampüs uyarısı, gün başına saat.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Course } from '../data/schema.ts';
import { buildOptions } from '../solver/options.ts';
import type { SolveResult } from '../solver/solve.ts';
import { scheduleKey } from '../solver/stats.ts';
import { Compare } from './Compare.tsx';
import { DayList } from './DayList.tsx';
import { Results } from './Results.tsx';

const c = (code: string, day: 0 | 1 | 2, hours: number[], room = 'S-E1 101'): Course => ({
  code,
  name: code,
  sourceUrl: '',
  ects: 5,
  sections: [
    {
      id: `${code}.01`,
      code: '01',
      parent: null,
      online: false,
      sessions: [{ day, hours, room, instructors: ['Dr. A'] }],
    },
  ],
});
const A = c('AA 101', 0, [9, 10]);
const B = c('BB 101', 0, [11], 'K-201');
const C = c('CC 101', 1, [14]);
const courses = [A, B, C];
const sched = (cs: Course[], score: number) => ({
  options: cs.map((x) => buildOptions(x)[0]!),
  droppedCourses: [],
  conflictSlots: [],
  score,
});
const result: SolveResult = {
  schedules: [sched([A, B], 1), sched([A, C], 2)],
  truncated: false,
  elapsedMs: 1,
};

describe('Results B', () => {
  it('sıralama seçimi değişince bildirir', async () => {
    const onSort = vi.fn();
    render(
      <Results
        result={result}
        courses={courses}
        index={0}
        onIndex={() => {}}
        sortKey="puan"
        onSort={onSort}
      />,
    );
    await userEvent.selectOptions(screen.getByLabelText('Sırala'), 'gun');
    expect(onSort).toHaveBeenCalledWith('gun');
  });

  it('favoriye ekler (yıldız) ve durumunu gösterir', async () => {
    const onToggleFavorite = vi.fn();
    const { rerender } = render(
      <Results
        result={result}
        courses={courses}
        index={0}
        onIndex={() => {}}
        onToggleFavorite={onToggleFavorite}
        favorites={new Set()}
      />,
    );
    const fav = screen.getByRole('button', { name: /Favori/ });
    expect(fav).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(fav);
    expect(onToggleFavorite).toHaveBeenCalledWith(scheduleKey(result.schedules[0]!));
    rerender(
      <Results
        result={result}
        courses={courses}
        index={0}
        onIndex={() => {}}
        onToggleFavorite={onToggleFavorite}
        favorites={new Set([scheduleKey(result.schedules[0]!)])}
      />,
    );
    expect(screen.getByRole('button', { name: /Favori/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('arka arkaya farklı kampüs uyarısı', () => {
    render(<Results result={result} courses={courses} index={0} onIndex={() => {}} />);
    expect(screen.getByText(/Pazartesi 11:00.*kampüs değişiyor \(S → K\)/)).toBeInTheDocument();
  });
});

describe('Compare', () => {
  it("favori programları yan yana: gün, boşluk, saat, AKTS ve farklı section'lar", () => {
    render(<Compare schedules={result.schedules} courses={courses} onClose={() => {}} onPick={() => {}} />);
    const table = screen.getByRole('table', { name: 'Program karşılaştırma' });
    expect(table.querySelector('caption')).toHaveTextContent('Program karşılaştırma');
    for (const th of table.querySelectorAll('th')) expect(th).toHaveAttribute('scope');
    expect(within(table).getByRole('row', { name: /Kampüs günü/ })).toHaveTextContent(/1.*2/);
    expect(within(table).getByRole('row', { name: /Yalnız bu programda/ })).toHaveTextContent('BB 101.01');
  });
});

describe('DayList gün başına saat', () => {
  it('gün başlığında toplam ders saati', () => {
    render(<DayList options={result.schedules[0]!.options} courses={courses} />);
    expect(screen.getByRole('heading', { name: /Pazartesi · 3 saat/ })).toBeInTheDocument();
  });
});
