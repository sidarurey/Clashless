import { render, screen } from '@testing-library/react';
import { course, sec } from '../test-data/courses.ts';
import { prereqLevels } from '../student/progress.ts';
import { PrereqMap } from './PrereqMap.tsx';

const c = (code: string, prereqText?: string) => ({
  ...course(code, [sec(code, '01', [[0, [9]]])]),
  prereqText,
});
const courses = [c('CMPE 101'), c('CMPE 201', 'CMPE 101'), c('CMPE 301', 'CMPE 201'), c('MATH 101')];

describe('ön koşul haritası (K-023)', () => {
  it('iki kademe zincir', () => {
    expect(prereqLevels('CMPE 101', courses)).toEqual([['CMPE 101'], ['CMPE 201'], ['CMPE 301']]);
  });
  it('SVG erişilebilir adla çizilir; açtığı ders yoksa çizilmez', () => {
    const { unmount } = render(<PrereqMap code="CMPE 101" courses={courses} />);
    expect(
      screen.getByRole('img', { name: 'CMPE 101 geçilince açılan dersler: CMPE 201, CMPE 301' }),
    ).toBeInTheDocument();
    unmount();
    const { container } = render(<PrereqMap code="MATH 101" courses={courses} />);
    expect(container).toBeEmptyDOMElement();
  });
});
