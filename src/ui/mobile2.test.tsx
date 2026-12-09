// Telefon: gün gün liste, bloğa dokununca ayrıntı, kaydırarak program değiştirme.
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildOptions } from '../solver/options.ts';
import type { SolveResult } from '../solver/solve.ts';
import { CMPE351 } from '../test-data/courses.ts';
import { DayList } from './DayList.tsx';
import { Results } from './Results.tsx';
import { WeeklyGrid } from './WeeklyGrid.tsx';

const course = {
  ...CMPE351,
  sections: CMPE351.sections.map((s) => ({
    ...s,
    sessions: s.sessions.map((x) => ({ ...x, room: 'S-E1 305', instructors: ['Dr. Örnek'] })),
  })),
};
const opts = buildOptions(course);
const result: SolveResult = {
  schedules: opts
    .slice(0, 3)
    .map((o, i) => ({ options: [o], droppedCourses: [], conflictSlots: [], score: i })),
  truncated: false,
  elapsedMs: 1,
};

describe('DayList', () => {
  it('gün gün, saat sırasıyla; section, tür, derslik ve hoca yazar', () => {
    render(<DayList options={[opts[0]!]} courses={[course]} />);
    const days = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(days.length).toBeGreaterThan(0);
    const first = screen.getAllByRole('listitem')[0]!;
    expect(first).toHaveTextContent(/\d\d:00–\d\d:00/);
    expect(first).toHaveTextContent('S-E1 305');
    expect(first).toHaveTextContent('Dr. Örnek');
  });
  it('çakışan saatleri işaretler', () => {
    const o = opts[0]!;
    const sec = course.sections.find((s) => s.id === o.sectionIds[0])!;
    const slot = {
      day: sec.sessions[0]!.day,
      hour: sec.sessions[0]!.hours[0]!,
      courses: ['CMPE 351', 'XX 101'],
    };
    render(<DayList options={[o]} courses={[course]} conflictSlots={[slot]} />);
    expect(screen.getAllByText(/çakışma/).length).toBeGreaterThan(0);
  });
});

describe('DayList: boşluk satırı (G-086)', () => {
  it('aynı gün iki ders arasında boşluğu yazar', () => {
    const c = {
      code: 'Z 1',
      name: 'Z',
      sourceUrl: 'x',
      sections: [
        {
          id: 'Z 1.01',
          code: '01',
          parent: null,
          online: false,
          sessions: [
            { day: 0 as const, hours: [9], room: '', instructors: [] },
            { day: 0 as const, hours: [12, 13], room: '', instructors: [] },
          ],
        },
      ],
    };
    render(<DayList options={buildOptions(c)} courses={[c]} />);
    expect(screen.getByTestId('day-gap')).toHaveTextContent('2 saat boşluk');
  });
});

describe('DayList: çakışma kartı (G-087)', () => {
  it('aynı saatte çakışan iki ders tek uyarı kartında', () => {
    const mk = (code: string) => ({
      code,
      name: code,
      sourceUrl: 'x',
      sections: [
        {
          id: `${code}.01`,
          code: '01',
          parent: null,
          online: false,
          sessions: [{ day: 0 as const, hours: [9, 10], room: '', instructors: [] }],
        },
      ],
    });
    const a = mk('A 1');
    const b = mk('B 1');
    const slots = [9, 10].map((hour) => ({ day: 0 as const, hour, courses: ['A 1', 'B 1'] }));
    render(
      <DayList options={[...buildOptions(a), ...buildOptions(b)]} courses={[a, b]} conflictSlots={slots} />,
    );
    const cards = screen.getAllByTestId('day-conflict');
    expect(cards).toHaveLength(1);
    expect(cards[0]).toHaveTextContent('⚠ Çakışma: A 1 ve B 1');
    expect(screen.queryByText('⚠ çakışma')).toBeNull();
  });
});

describe('Results: yazdırma başlığı (G-106)', () => {
  it('dönem, ders sayısı ve çakışma özeti', () => {
    render(
      <Results result={result} courses={[course]} termLabel="2026-2027 Bahar" index={0} onIndex={() => {}} />,
    );
    expect(screen.getByTestId('print-head')).toHaveTextContent(
      /^2026-2027 Bahar · .+ · 1 ders · çakışma yok$/,
    );
  });
});

describe('WeeklyGrid: bloğa dokununca ayrıntı', () => {
  it('ayrıntı panelini açar ve kapatır', async () => {
    render(<WeeklyGrid options={[opts[0]!]} courses={[course]} />);
    const id = opts[0]!.sectionIds[0]!;
    await userEvent.click(
      screen.getAllByRole('button', { name: new RegExp(`^${id.replace(/[./]/g, '\\$&')}\\s.*ayrıntı$`) })[0]!,
    );
    const panel = screen.getByRole('region', { name: 'Section ayrıntısı' });
    expect(panel).toHaveTextContent('CMPE 351 · teori');
    expect(panel).toHaveTextContent('Dr. Örnek');
    await userEvent.click(within(panel).getByRole('button', { name: 'Kapat' }));
    expect(screen.queryByRole('region', { name: 'Section ayrıntısı' })).toBeNull();
  });
});

describe('WeeklyGrid: ayrıntıdan sabitle / hariç tut (G-041, G-042)', () => {
  const open = async () => {
    const id = opts[0]!.sectionIds[0]!;
    await userEvent.click(
      screen.getAllByRole('button', { name: new RegExp(`^${id.replace(/[./]/g, '\\$&')}\\s.*ayrıntı$`) })[0]!,
    );
    return { id, panel: screen.getByRole('region', { name: 'Section ayrıntısı' }) };
  };
  it('sabitle ve hariç tut düğmeleri section kimliğiyle çağırır', async () => {
    const onPin = vi.fn();
    const onExclude = vi.fn();
    render(<WeeklyGrid options={[opts[0]!]} courses={[course]} onPin={onPin} onExclude={onExclude} />);
    let { id, panel } = await open();
    await userEvent.click(within(panel).getByRole('button', { name: "Bu section'ı sabitle" }));
    expect(onPin).toHaveBeenCalledWith('CMPE 351', id);
    ({ id, panel } = await open());
    await userEvent.click(within(panel).getByRole('button', { name: "Bu section'ı hariç tut" }));
    expect(onExclude).toHaveBeenCalledWith('CMPE 351', id);
  });
  it('işleyici yoksa düğme yok', async () => {
    render(<WeeklyGrid options={[opts[0]!]} courses={[course]} />);
    const { panel } = await open();
    expect(within(panel).queryByRole('button', { name: /sabitle/ })).toBeNull();
  });
});

describe('Results: görünüm ve kaydırma', () => {
  it('Tablo / Gün gün arasında geçer', async () => {
    render(<Results result={result} courses={[course]} index={0} onIndex={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: 'Gün gün' }));
    expect(screen.getByTestId('day-list')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tablo' }));
    expect(screen.queryByTestId('day-list')).toBeNull();
  });
  it('sola kaydırınca sonraki, sağa kaydırınca önceki program', () => {
    const onIndex = vi.fn();
    render(<Results result={result} courses={[course]} index={1} onIndex={onIndex} />);
    const area = screen.getByTestId('swipe-area');
    fireEvent.touchStart(area, { touches: [{ clientX: 300, clientY: 100 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 150, clientY: 110 }] });
    expect(onIndex).toHaveBeenLastCalledWith(2);
    fireEvent.touchStart(area, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 260, clientY: 95 }] });
    expect(onIndex).toHaveBeenLastCalledWith(0);
    onIndex.mockClear();
    // dikey kaydırma (sayfayı kaydırmak) program değiştirmez
    fireEvent.touchStart(area, { touches: [{ clientX: 100, clientY: 100 }] });
    fireEvent.touchEnd(area, { changedTouches: [{ clientX: 180, clientY: 300 }] });
    expect(onIndex).not.toHaveBeenCalled();
  });
});

describe('WeeklyGrid: meşgul saat adı (G-047)', () => {
  it('boş hücrede adıyla gri blok', () => {
    render(<WeeklyGrid options={[]} courses={[]} blocked={[{ day: 3, from: 14, to: 15, label: 'İş' }]} />);
    const blocks = screen.getAllByTestId('busy-block');
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toHaveTextContent('İş');
  });
});

describe('WeeklyGrid: renksiz çakışma (K-087)', () => {
  it('çakışan hücrede ikon da var', () => {
    const o = opts[0]!;
    const sec = course.sections.find((s) => s.id === o.sectionIds[0])!;
    const slot = {
      day: sec.sessions[0]!.day,
      hour: sec.sessions[0]!.hours[0]!,
      courses: ['CMPE 351', 'XX 101'],
    };
    render(<WeeklyGrid options={[o]} courses={[course]} conflictSlots={[slot]} />);
    expect(screen.getAllByTestId('conflict-icon').length).toBeGreaterThan(0);
  });
});

describe('WeeklyGrid: düz metin özet (K-086)', () => {
  it('gün adı, section ve saat aralığı', () => {
    render(<WeeklyGrid options={[opts[0]!]} courses={[course]} />);
    expect(screen.getByTestId('grid-text').textContent).toMatch(/^\S+: CMPE 351\.\S+ \d\d:00–\d\d:00/);
  });
});

describe('Results: yedeksiz dersler (K-019)', () => {
  it('başka section takımı olmayan dersi yazar', () => {
    const two = { ...result, schedules: result.schedules.slice(0, 2) };
    render(<Results result={two} courses={[course]} index={0} onIndex={() => {}} />);
    // Tek dersli programlarda iki program birbirinin yedeğidir: yedeksiz ders yok.
    expect(screen.queryByTestId('fragile')).toBeNull();
  });
  it('bir dersin yedeği yoksa onu yazar', async () => {
    const { course: mk, sec: sc } = await import('../test-data/courses.ts');
    const a = mk('A 101', [sc('A 101', '01', [[0, [9]]]), sc('A 101', '02', [[1, [9]]])]);
    const b = mk('B 101', [sc('B 101', '01', [[2, [9]]])]);
    const [a1, a2] = buildOptions(a);
    const [b1] = buildOptions(b);
    const r: SolveResult = {
      schedules: [
        { options: [a1!, b1!], droppedCourses: [], conflictSlots: [], score: 0 },
        { options: [a2!, b1!], droppedCourses: [], conflictSlots: [], score: 1 },
      ],
      truncated: false,
      elapsedMs: 1,
    };
    render(<Results result={r} courses={[a, b]} index={0} onIndex={() => {}} />);
    expect(screen.getByTestId('fragile')).toHaveTextContent('Yedeksiz: B 101.');
  });
  it('tek program varsa uyarı gösterilmez', () => {
    const one = { ...result, schedules: result.schedules.slice(0, 1) };
    render(<Results result={one} courses={[course]} index={0} onIndex={() => {}} />);
    expect(screen.queryByTestId('fragile')).toBeNull();
  });
});

describe('Results: lab/PS çeşitleri (G-038)', () => {
  it('aynı teoriyle farklı lab programlarını gösterir ve oraya gider', async () => {
    const own = buildOptions(course);
    // CMPE351: .01 teorisinin iki labı var (0101, 0102)
    const same = own.filter((o) => o.sectionIds[0] === 'CMPE 351.01');
    const r: SolveResult = {
      schedules: same.map((o, i) => ({ options: [o], droppedCourses: [], conflictSlots: [], score: i })),
      truncated: false,
      elapsedMs: 1,
    };
    const onIndex = vi.fn();
    render(<Results result={r} courses={[course]} index={0} onIndex={onIndex} />);
    expect(screen.getByTestId('lab-variants')).toHaveTextContent('1 lab/PS çeşidi daha var');
    await userEvent.click(screen.getByRole('button', { name: '#2' }));
    expect(onIndex).toHaveBeenCalledWith(1);
  });
});
