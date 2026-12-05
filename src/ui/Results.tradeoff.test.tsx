// Gösterilen programla sonraki (sonuncudaysa önceki) program arasındaki farklar.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildOptions } from '../solver/options.ts';
import type { Schedule, SolveResult } from '../solver/solve.ts';
import { course, sec } from '../test-data/courses.ts';
import { Results } from './Results.tsx';

const A = course('AA 101', [sec('AA 101', '01', [[0, [9]]]), sec('AA 101', '02', [[1, [9]]])]);
const B = course('BB 101', [sec('BB 101', '01', [[0, [14]]]), sec('BB 101', '02', [[4, [14]]])]);
const sched = (a: number, b: number, score: number): Schedule => ({
  options: [buildOptions(A)[a]!, buildOptions(B)[b]!],
  droppedCourses: [],
  conflictSlots: [],
  score,
});
const result = (schedules: Schedule[]): SolveResult => ({ schedules, truncated: false, elapsedMs: 1 });

describe('Results — yanındaki programla farkı', () => {
  it('gün, boşluk ve section farklarını özetler; o programa geçirir', async () => {
    const onIndex = vi.fn();
    render(
      <Results
        result={result([sched(0, 0, 0), sched(1, 1, 1)])}
        courses={[A, B]}
        index={0}
        onIndex={onIndex}
      />,
    );
    await userEvent.click(screen.getByText('Sonraki programla farkı'));
    expect(screen.getByText('Kampüs günü: 1 → 2')).toBeInTheDocument();
    expect(screen.getByText('Ders arası boşluk: 4 → 0 saat')).toBeInTheDocument();
    expect(screen.getByText(/AA 101: 01 → 02/)).toBeInTheDocument();
    expect(screen.getByText(/BB 101: 01 → 02/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: "Program 2'ye geç" }));
    expect(onIndex).toHaveBeenCalledWith(1);
  });

  it('son programdayken öncekiyle karşılaştırır', () => {
    render(
      <Results
        result={result([sched(0, 0, 0), sched(1, 0, 1), sched(1, 1, 2)])}
        courses={[A, B]}
        index={2}
        onIndex={() => {}}
      />,
    );
    expect(screen.getByText('Önceki programla farkı')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: "Program 2'ye geç", hidden: true })).toBeInTheDocument();
  });

  it('tek program varsa panel yok', () => {
    render(<Results result={result([sched(0, 0, 0)])} courses={[A, B]} index={0} onIndex={() => {}} />);
    expect(screen.queryByText(/programla farkı/)).toBeNull();
  });
});
