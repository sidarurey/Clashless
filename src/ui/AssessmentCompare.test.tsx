import { render, screen, within } from '@testing-library/react';
import type { Course } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { AssessmentCompare } from './AssessmentCompare.tsx';

const withAssess = (code: string, a: [string, number][]): Course =>
  ({
    ...course(code, [sec(code, '01', [[0, [9]]])]),
    detail: { assessment: a.map(([type, percent]) => ({ type, count: 1, percent })) },
  }) as unknown as Course;

describe('AssessmentCompare (K-032)', () => {
  it('dersleri ve oranları tabloda yan yana gösterir', () => {
    render(
      <AssessmentCompare
        courses={[
          withAssess('A 101', [
            ['Ara Sınav', 40],
            ['Dönem Sonu Sınavı', 60],
          ]),
          withAssess('B 101', [
            ['Proje', 50],
            ['Dönem Sonu Sınavı', 50],
          ]),
        ]}
      />,
    );
    const row = screen.getByRole('row', { name: /B 101/ });
    expect(
      within(row)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['–', '%50', '%50']);
  });
  it('tek derste gösterilmez', () => {
    const { container } = render(<AssessmentCompare courses={[withAssess('A 101', [['Proje', 100]])]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
