import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { course, sec } from '../test-data/courses.ts';
import { CourseSearch } from './CourseSearch.tsx';

const courses = [
  { ...course('CMPE 351', []), name: 'Veritabanı Sistemleri' },
  { ...course('İŞL 101', []), name: 'İşletmeye Giriş' },
];

describe('CourseSearch', () => {
  it('ders adının bir kısmıyla bulur', async () => {
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.type(screen.getByRole('searchbox'), 'veri');
    expect(screen.getByRole('button', { name: /CMPE 351 Veritabanı Sistemleri/ })).toBeInTheDocument();
  });

  it('boşluksuz ve küçük harfli kodla bulur', async () => {
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe351');
    expect(screen.getByRole('button', { name: /CMPE 351/ })).toBeInTheDocument();
  });

  it('Türkçe büyük/küçük harfi doğru eşler', async () => {
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.type(screen.getByRole('searchbox'), 'işletme');
    expect(screen.getByRole('button', { name: /İŞL 101/ })).toBeInTheDocument();
  });

  it('tıklayınca ekler ve sepetteki dersi listelemez', async () => {
    const onAdd = vi.fn();
    const { rerender } = render(<CourseSearch courses={courses} inCart={new Set()} onAdd={onAdd} />);
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe');
    await userEvent.click(screen.getByRole('button', { name: /CMPE 351/ }));
    expect(onAdd).toHaveBeenCalledWith('CMPE 351');
    rerender(<CourseSearch courses={courses} inCart={new Set(['CMPE 351'])} onAdd={onAdd} />);
    expect(screen.queryByRole('button', { name: /CMPE 351/ })).toBeNull();
  });

  it('ekledikten sonra arama kutusunu temizler', async () => {
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe');
    await userEvent.click(screen.getByRole('button', { name: /CMPE 351/ }));
    expect(screen.getByRole('searchbox')).toHaveValue('');
  });

  it('gizlenen dersi göstermez, etiketleri yazar', async () => {
    render(
      <CourseSearch
        courses={courses}
        inCart={new Set()}
        onAdd={() => {}}
        hidden={new Set(['İŞL 101'])}
        badges={new Map([['CMPE 351', ['Tekrar alınabilir']]])}
      />,
    );
    await userEvent.type(screen.getByRole('searchbox'), 'i');
    expect(screen.queryByRole('button', { name: /İŞL 101/ })).toBeNull();
    await userEvent.clear(screen.getByRole('searchbox'));
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe');
    expect(screen.getByText('Tekrar alınabilir')).toBeInTheDocument();
  });
});

describe('CourseSearch — saat özeti', () => {
  it('sonuçta dersin gün ve saat özeti görünür', async () => {
    const withTimes = [
      {
        ...course('AA 101', [
          sec('AA 101', '01', [
            [0, [9, 10, 11]],
            [3, [13]],
          ]),
        ]),
        name: 'Deneme',
      },
    ];
    render(<CourseSearch courses={withTimes} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.type(screen.getByRole('searchbox'), 'aa101');
    expect(screen.getByRole('button', { name: /AA 101 Deneme/ })).toHaveTextContent('Pzt 9–11, Per 13');
  });
});
