import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CMPE351 } from '../test-data/courses.ts';
import { buildOptions } from '../solver/options.ts';
import type { Schedule, SolveResult } from '../solver/solve.ts';
import { Results } from './Results.tsx';

const opts = buildOptions(CMPE351);
const sched = (i: number, extra: Partial<Schedule> = {}): Schedule => ({
  options: [opts[i % opts.length]!],
  droppedCourses: [],
  conflictSlots: [],
  score: i,
  ...extra,
});
const result = (n: number, truncated = false): SolveResult => ({
  schedules: Array.from({ length: n }, (_, i) => sched(i)),
  truncated,
  elapsedMs: 3,
});

describe('Results', () => {
  it('kaç program bulunduğunu söyler ve ilkini gösterir', () => {
    render(<Results result={result(12)} courses={[CMPE351]} index={0} onIndex={() => {}} />);
    expect(screen.getByText('12 program bulundu')).toBeInTheDocument();
    expect(screen.getByText('1 / 12')).toBeInTheDocument();
    expect(screen.getAllByText('CMPE 351.01').length).toBeGreaterThan(0);
  });

  it('sınır aşılınca en iyi 200 notu', () => {
    render(<Results result={result(200, true)} courses={[CMPE351]} index={0} onIndex={() => {}} />);
    expect(screen.getByText('En iyi 200 program gösteriliyor')).toBeInTheDocument();
  });

  it('sonraki programa geçer', async () => {
    const onIndex = vi.fn();
    render(<Results result={result(3)} courses={[CMPE351]} index={0} onIndex={onIndex} />);
    await userEvent.click(screen.getByRole('button', { name: 'Sonraki program' }));
    expect(onIndex).toHaveBeenCalledWith(1);
  });

  it('çakışmalı programda danışman onayı uyarısı verir', () => {
    const r: SolveResult = {
      schedules: [sched(0, { conflictSlots: [{ day: 4, hour: 9, courses: ['A', 'B'] }] })],
      truncated: false,
      elapsedMs: 1,
    };
    render(<Results result={r} courses={[CMPE351]} index={0} onIndex={() => {}} />);
    expect(screen.getByText(/Bu program danışman onayı gerektirir/)).toBeInTheDocument();
  });

  it('bırakılan isteğe bağlı dersleri söyler', () => {
    const r: SolveResult = {
      schedules: [sched(0, { droppedCourses: ['CMPE 411'] })],
      truncated: false,
      elapsedMs: 1,
    };
    render(<Results result={r} courses={[CMPE351]} index={0} onIndex={() => {}} />);
    expect(screen.getByText('Sığmadığı için bırakıldı: CMPE 411')).toBeInTheDocument();
  });

  it('haftalık ders saatini ve ortalama zorluğu gösterir (dönemlik AKTS iş yükü değil)', () => {
    const detail = {
      ects: 6,
      year: 3,
      theoryHours: 3,
      practiceHours: 2,
      workloadHours: 153,
      assessment: [],
      prereqCodes: [],
      weeklyTopics: [],
    };
    const c = {
      ...CMPE351,
      detail,
      difficulty: { overall: 6.1, components: [], workloadScore: 5, tags: [] },
    };
    render(<Results result={result(1)} courses={[c]} index={0} onIndex={() => {}} />);
    const stats = screen.getByTestId('stats');
    const weekly = result(1).schedules[0]!.options[0]!.parts.length; // en az teori ders saati kadar
    expect(stats.textContent).toMatch(/^\d+ saat haftalık ders/);
    expect(Number(/^(\d+) saat haftalık/.exec(stats.textContent!)![1])).toBeGreaterThanOrEqual(weekly);
    expect(stats).toHaveTextContent('6.1/10 ortalama zorluk');
    expect(stats).not.toHaveTextContent('153');
  });

  it('dönem tarihleri varsa takvim dosyası indirir', async () => {
    const create = vi.fn(() => 'blob:x');
    const revoke = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    render(
      <Results
        result={result(1)}
        courses={[CMPE351]}
        index={0}
        onIndex={() => {}}
        termDates={{ start: '2027-01-25', end: '2027-04-22' }}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Takvime aktar (.ics)' }));
    // Takvim modülü düğmeye basınca yüklenir (dinamik import): sonucu bekle.
    await vi.waitFor(() => expect(create).toHaveBeenCalled());
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it('dönem tarihleri yoksa takvim düğmesi görünmez', () => {
    render(<Results result={result(1)} courses={[CMPE351]} index={0} onIndex={() => {}} />);
    expect(screen.queryByRole('button', { name: /Takvime aktar/ })).toBeNull();
  });

  it('"bu section dolarsa" ile section hariç tutulur', async () => {
    const onExclude = vi.fn();
    render(
      <Results result={result(1)} courses={[CMPE351]} index={0} onIndex={() => {}} onExclude={onExclude} />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'CMPE 351.01 dolarsa alternatif bul' }));
    expect(onExclude).toHaveBeenCalledWith('CMPE 351', 'CMPE 351.01');
  });

  it('arama tamamlanmadıysa dürüst not gösterir', () => {
    render(
      <Results result={{ ...result(3), complete: false }} courses={[CMPE351]} index={0} onIndex={() => {}} />,
    );
    expect(
      screen.getByText(/Arama süresi doldu; bulunan en iyi programlar gösteriliyor/),
    ).toBeInTheDocument();
  });
});

describe('Results — hariç tutulanları geri al (faz 3 M15)', () => {
  it("hariç tutulan section'ları listeler ve geri alır", async () => {
    const onUnexclude = vi.fn();
    render(
      <Results
        result={result(1)}
        courses={[CMPE351]}
        index={0}
        onIndex={() => {}}
        onExclude={() => {}}
        excluded={[{ courseCode: 'CMPE 351', sectionId: 'CMPE 351.02' }]}
        onUnexclude={onUnexclude}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'CMPE 351.02 hariç tutmayı geri al' }));
    expect(onUnexclude).toHaveBeenCalledWith('CMPE 351', 'CMPE 351.02');
  });
});
