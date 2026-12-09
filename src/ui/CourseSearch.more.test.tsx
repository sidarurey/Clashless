import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Course } from '../data/schema.ts';
import { course, sec } from '../test-data/courses.ts';
import { CourseSearch } from './CourseSearch.tsx';

const withHoca = (c: Course, name: string): Course => ({
  ...c,
  sections: c.sections.map((s) => ({
    ...s,
    sessions: s.sessions.map((x) => ({ ...x, instructors: [name] })),
  })),
});
const courses = [
  withHoca(
    { ...course('CMPE 351', [sec('CMPE 351', '01', [[0, [9]]])]), name: 'Veritabanı Sistemleri' },
    'Dr. Ayşe Örnek',
  ),
  withHoca(
    { ...course('CMPE 361', [sec('CMPE 361', '01', [[1, [9]]])]), name: 'Oyun Programlama' },
    'Dr. Mert Deneme',
  ),
];

describe('CourseSearch: hoca, Enter, sığma', () => {
  it('hoca adıyla bulur', async () => {
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.type(screen.getByRole('searchbox'), 'ayşe');
    expect(screen.getByRole('button', { name: /CMPE 351/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CMPE 361/ })).toBeNull();
  });

  it('Enter ilk sonucu ekler', async () => {
    const onAdd = vi.fn();
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={onAdd} />);
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe{Enter}');
    expect(onAdd).toHaveBeenCalledWith('CMPE 351');
  });

  it('programa sığıp sığmadığını gösterir ve yalnızca sığanları süzer', async () => {
    const fits = (code: string) => code === 'CMPE 361';
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} fits={fits} />);
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe');
    expect(screen.getByRole('button', { name: /CMPE 351.*çakışır/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /CMPE 361.*sığar/ })).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Yalnızca programıma sığanlar'));
    expect(screen.queryByRole('button', { name: /CMPE 351/ })).toBeNull();
  });

  it('program yokken sığma süzgeci görünmez', () => {
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} />);
    expect(screen.queryByLabelText('Yalnızca programıma sığanlar')).toBeNull();
  });
});

describe('CourseSearch: boşluğuma uyanlar (G-057)', () => {
  it('işaretliyken yalnız seçmeli kalemine uyan dersler', async () => {
    render(
      <CourseSearch
        courses={courses}
        inCart={new Set()}
        onAdd={() => {}}
        slotCodes={new Set(['CMPE 361'])}
      />,
    );
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe');
    await userEvent.click(screen.getByLabelText('Yalnızca seçmeli boşluğuma uyanlar'));
    expect(screen.getByRole('button', { name: /CMPE 361/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CMPE 351/ })).toBeNull();
  });
  it('kalem bilgisi yoksa kutu görünmez', () => {
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} />);
    expect(screen.queryByLabelText('Yalnızca seçmeli boşluğuma uyanlar')).toBeNull();
  });
});

describe('CourseSearch: zorluk süzgeci (G-079)', () => {
  it('işaretliyken yalnız zorluğu ≤ 5 olanlar', async () => {
    const d = (c: Course, overall: number) => ({ ...c, difficulty: { overall } }) as unknown as Course;
    render(
      <CourseSearch courses={[d(courses[0]!, 4), d(courses[1]!, 8)]} inCart={new Set()} onAdd={() => {}} />,
    );
    await userEvent.type(screen.getByRole('searchbox'), 'cmpe');
    expect(screen.getByRole('button', { name: /CMPE 361/ })).toBeInTheDocument();
    await userEvent.click(screen.getByLabelText('Yalnızca zorluk ≤ 5'));
    expect(screen.getByRole('button', { name: /CMPE 351/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /CMPE 361/ })).toBeNull();
  });
});

describe('CourseSearch: büyük veride gecikme (G-171)', () => {
  it('500+ derste sonuç 100 ms sonra gelir; küçük veride anında', async () => {
    const many = Array.from({ length: 600 }, (_, i) =>
      course(`ZZ ${String(i).padStart(3, '0')}`, [sec(`ZZ ${String(i).padStart(3, '0')}`, '01', [[0, [9]]])]),
    );
    const { unmount } = render(<CourseSearch courses={many} inCart={new Set()} onAdd={() => {}} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'zz 599' } });
    expect(screen.queryByRole('button', { name: /ZZ 599/ })).toBeNull();
    expect(await screen.findByRole('button', { name: /ZZ 599/ })).toBeInTheDocument();
    unmount();
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={() => {}} />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'cmpe 351' } });
    expect(screen.getByRole('button', { name: /CMPE 351/ })).toBeInTheDocument();
  });
});

describe('CourseSearch: konu araması (G-077)', () => {
  it('haftalık konuda geçen kelimeyle dersi bulur ve konuyu gösterir', async () => {
    const withTopics = {
      ...courses[0]!,
      detail: { weeklyTopics: [{ week: 3, topic: 'SQL sorguları' }] },
    } as unknown as Course;
    render(<CourseSearch courses={[withTopics, courses[1]!]} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.type(screen.getByRole('searchbox'), 'sql');
    const hit = screen.getByRole('button', { name: /CMPE 351/ });
    expect(hit).toHaveTextContent('konu: SQL sorguları');
    expect(screen.queryByRole('button', { name: /CMPE 361/ })).toBeNull();
  });
});

describe('CourseSearch: ok tuşları (G-060)', () => {
  it('aşağı/yukarı ok sonuçlar arasında gezer, Enter ekler, Esc aramaya döner', async () => {
    const onAdd = vi.fn();
    render(<CourseSearch courses={courses} inCart={new Set()} onAdd={onAdd} />);
    const box = screen.getByRole('searchbox');
    await userEvent.type(box, 'cmpe');
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toHaveTextContent('CMPE 351');
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toHaveTextContent('CMPE 361');
    await userEvent.keyboard('{ArrowUp}{Escape}');
    expect(document.activeElement).toBe(box);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onAdd).toHaveBeenCalledWith('CMPE 361');
  });
});
