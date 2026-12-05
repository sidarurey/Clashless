// D grubu: ders ayrıntı kartı, açtığı dersler, müfredat ilerlemesi, bölüm süzgeci.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Course } from '../data/schema.ts';
import { parseCurriculum } from '../student/parseCurriculum.ts';
import { buildStatus } from '../student/status.ts';
import { curriculumProgress, unlocks } from '../student/progress.ts';
import { course, sec } from '../test-data/courses.ts';
import { CourseDetailCard } from './CourseDetailCard.tsx';
import { CourseSearch } from './CourseSearch.tsx';

const withDetail = (c: Course): Course => ({
  ...c,
  name: 'Veritabanı Sistemleri',
  prereqText: 'CMPE 101',
  detail: {
    ects: 6,
    year: 3,
    theoryHours: 3,
    practiceHours: 2,
    workloadHours: 150,
    assessment: [
      { type: 'Ara Sınav', count: 1, percent: 40 },
      { type: 'Dönem Sonu Sınavı', count: 1, percent: 60 },
    ],
    prereqCodes: ['CMPE 101'],
    weeklyTopics: [
      { week: 1, topic: 'Giriş' },
      { week: 2, topic: 'ER modeli' },
    ],
    policyText: "Derslerin %70'ine devam zorunludur.",
  },
});
const db = withDetail(course('CMPE 351', [sec('CMPE 351', '01', [[0, [9]]])]));
const adv: Course = {
  ...course('CMPE 451', [sec('CMPE 451', '01', [[1, [9]]])]),
  prereqText: 'CMPE 351 veya CMPE 352',
};

describe('unlocks', () => {
  it('ön koşulunda bu ders geçen dersler', () => {
    expect(unlocks('CMPE 351', [db, adv])).toEqual(['CMPE 451']);
  });
});

describe('CourseDetailCard', () => {
  it('not dağılımı, devam şartı, haftalık konular, ön koşul ve açtığı dersler', () => {
    render(<CourseDetailCard course={db} courses={[db, adv]} />);
    expect(screen.getByText(/Ara sınav %40/)).toBeInTheDocument();
    expect(screen.getByText(/%70'ine devam zorunludur/)).toBeInTheDocument();
    expect(screen.getByText('ER modeli')).toBeInTheDocument();
    expect(screen.getByText(/Ön koşul: CMPE 101/)).toBeInTheDocument();
    expect(screen.getByText(/Geçince açılır: CMPE 451/)).toBeInTheDocument();
  });
  it('ayrıntı yoksa açıkça söyler', () => {
    render(<CourseDetailCard course={course('XX 101', [])} courses={[]} />);
    expect(screen.getByText(/ayrıntısı henüz eklenmedi/)).toBeInTheDocument();
  });
});

describe('curriculumProgress', () => {
  it('geçilen, devam eden ve toplam kredi', () => {
    const text =
      '1. YIL / GÜZ\nAA 101\t6\t2025/Güz\tAA 101\tB\t\t\nBB 101\t4\t2025/Güz\tBB 101\tF\t\t\n1. YIL / BAHAR\nCC 101\t5\t2026/Bahar\tCC 101\tIP\t\t\nCMPE Fakülte Listesi\t5\t\t\t\t\t\n';
    const p = curriculumProgress(buildStatus(parseCurriculum(text)));
    expect(p).toEqual({ passed: 6, inProgress: 5, total: 20 });
  });
});

describe('bölüm süzgeci (arama)', () => {
  it('kod önekine göre süzer', async () => {
    const cs = ['CMPE 351', 'MATH 202', 'CMPE 361'].map((c) => course(c, [sec(c, '01', [[0, [9]]])]));
    render(<CourseSearch courses={cs} inCart={new Set()} onAdd={() => {}} />);
    await userEvent.selectOptions(screen.getByLabelText('Bölüm kodu'), 'MATH');
    expect(screen.getAllByRole('button', { name: /MATH 202/ })).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /CMPE/ })).toBeNull();
  });
});

describe('MyStatus ilerleme', () => {
  it('ders durumu yüklüyken kredi ilerlemesini gösterir', async () => {
    const { MyStatus } = await import('./MyStatus.tsx');
    const text = '1. YIL / GÜZ\nAA 101\t6\t2025/Güz\tAA 101\tB\t\t\nBB 101\t4\t\t\t\t\t\n';
    render(
      <MyStatus
        term={{ id: 'x', label: 'x', updatedAt: 'x', courses: [] }}
        text={text}
        remember={false}
        inCart={new Set()}
        onLoad={() => {}}
        onClear={() => {}}
        onAdd={() => {}}
      />,
    );
    expect(screen.getByText(/Müfredat ilerlemen: 6 \/ 10 kredi \(%60\)/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '6');
  });
});
