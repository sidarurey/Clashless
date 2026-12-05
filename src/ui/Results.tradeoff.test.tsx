import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildOptions } from '../solver/options.ts';
import type { Schedule, SolveResult } from '../solver/solve.ts';
import { course, sec } from '../test-data/courses.ts';
import { Results } from './Results.tsx';

const A = course('A 101', [
  sec('A 101', '01', [[0, [9]]]),
  sec('A 101', '02', [[1, [9]]]),
]);
const B = course('B 101', [
  sec('B 101', '01', [[0, [14]]]),
  sec('B 101', '02', [[4, [14]]]),
]);
const optionsA = buildOptions(A);
const optionsB = buildOptions(B);
const first: Schedule = {
  options: [optionsA[0]!, optionsB[0]!],
  droppedCourses: [],
  conflictSlots: [],
  score: 0,
};
const second: Schedule = {
  options: [optionsA[1]!, optionsB[1]!],
  droppedCourses: [],
  conflictSlots: [],
  score: 1,
};
const comparisonResult: SolveResult = {
  schedules: [first, second],
  truncated: false,
  elapsedMs: 1,
};

describe('Results — adjacent schedule tradeoffs', () => {
  it('summarizes day, gap, and section differences and jumps to the adjacent plan', async () => {
    const onIndex = vi.fn();
    render(
      <Results
        result={comparisonResult}
        courses={[A, B]}
        index={0}
        onIndex={onIndex}
      />,
    );

    await userEvent.click(screen.getByText('Yanındaki programla farkı'));
    expect(screen.getByText('Kampüs günleri: 1 → 2')).toBeInTheDocument();
    expect(screen.getByText('Ders arası boşluk: 4 → 0 saat')).toBeInTheDocument();
    expect(screen.getByText(/A 101: 01 → 02/)).toBeInTheDocument();
    expect(screen.getByText(/B 101: 01 → 02/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: "Program 2'e geç" }));
    expect(onIndex).toHaveBeenCalledWith(1);
  });

  it('shows no comparison panel when only one program exists', () => {
    render(
      <Results
        result={{ ...comparisonResult, schedules: [first] }}
        courses={[A, B]}
        index={0}
        onIndex={() => {}}
      />,
    );
    expect(screen.queryByText('Yanındaki programla farkı')).toBeNull();
  });
});
