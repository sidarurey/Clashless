import { render, screen } from '@testing-library/react';
import { course, sec } from '../test-data/courses.ts';
import { CourseDetailCard } from './CourseDetailCard.tsx';

// G-081: ders ayrıntısında dersin geçtiği seçmeli listeleri
describe('CourseDetailCard — seçmeli listeleri', () => {
  const c = course('CMPE 343', [sec('CMPE 343', '01', [[0, [9]]])]);
  it('dersi içeren listeleri yazar', () => {
    render(
      <CourseDetailCard
        course={c}
        courses={[c]}
        electiveLists={[
          { name: 'CMPE Bölüm Listesi', codes: ['CMPE 343'] },
          { name: 'Fakülte Listesi', codes: ['MATH 101'] },
          { name: 'Tüm Seçmeli', codes: ['CMPE 343'] },
        ]}
      />,
    );
    expect(screen.getByText('Seçmeli listeleri: CMPE Bölüm Listesi, Tüm Seçmeli')).toBeInTheDocument();
  });
  it('hiçbir listede yoksa satır yok', () => {
    render(<CourseDetailCard course={c} courses={[c]} electiveLists={[]} />);
    expect(screen.queryByText(/Seçmeli listeleri/)).toBeNull();
  });
});
