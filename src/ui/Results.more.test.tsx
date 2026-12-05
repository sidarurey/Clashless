import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CMPE351, course as mkCourse, sec } from '../test-data/courses.ts';
import { buildOptions } from '../solver/options.ts';
import type { SolveResult } from '../solver/solve.ts';
import { Results } from './Results.tsx';

const opts = buildOptions(CMPE351);
const result: SolveResult = {
  schedules: opts
    .slice(0, 3)
    .map((o, i) => ({ options: [o], droppedCourses: [], conflictSlots: [], score: i })),
  truncated: false,
  elapsedMs: 1,
};
const course = { ...CMPE351, ects: 6 };

describe('Results: özet, kayıt listesi, kilit, klavye', () => {
  it('program özetini gösterir (gün, boşluk, saat aralığı, AKTS)', () => {
    render(<Results result={result} courses={[course]} index={0} onIndex={() => {}} />);
    expect(screen.getByTestId('stats').textContent).toMatch(/gün kampüste.*[Bb]oşluk.*–.*6 AKTS/);
  });

  it('SIS kayıt listesini kopyalar ve ekran okuyucuya duyurur', async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    render(<Results result={result} courses={[course]} index={0} onIndex={() => {}} />);
    await user.click(screen.getByRole('button', { name: /Kayıt listesini kopyala/ }));
    expect(write).toHaveBeenCalledWith(expect.stringMatching(/^CMPE 351 — 01/));
    expect(screen.getByRole('status')).toHaveTextContent('Kayıt listesi kopyalandı');
  });

  it('ders durumu varken kayıt listesini SIS sırasıyla başlıklara ayırır', async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const other = mkCourse('AA 101', [sec('AA 101', '01', [[0, [9]]])]);
    const grouped: SolveResult = {
      schedules: [
        { options: [opts[0]!, buildOptions(other)[0]!], droppedCourses: [], conflictSlots: [], score: 0 },
      ],
      truncated: false,
      elapsedMs: 1,
    };
    render(
      <Results
        result={grouped}
        courses={[course, other]}
        index={0}
        onIndex={() => {}}
        registrationSets={{ retakes: new Set(['AA 101']), electives: new Set() }}
      />,
    );
    await user.click(screen.getByRole('button', { name: /Kayıt listesini kopyala/ }));
    expect(write).toHaveBeenCalledWith(
      `1. Alttan\nAA 101 — 01\n\n2. Paket\nCMPE 351 — ${opts[0]!.sectionIds.map((id) => id.slice(9)).join(', ')}`,
    );
  });

  it("Bu programı kilitle: gösterilen programın section'larını verir; kilitliyken Kilidi aç", async () => {
    const onLock = vi.fn();
    const onUnlock = vi.fn();
    const { rerender } = render(
      <Results
        result={result}
        courses={[course]}
        index={1}
        onIndex={() => {}}
        onLock={onLock}
        onUnlock={onUnlock}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Bu programı kilitle' }));
    expect(onLock).toHaveBeenCalledWith([{ courseCode: 'CMPE 351', sectionIds: opts[1]!.sectionIds }]);
    rerender(
      <Results
        result={result}
        courses={[course]}
        index={1}
        onIndex={() => {}}
        onLock={onLock}
        onUnlock={onUnlock}
        locked
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Kilidi aç' }));
    expect(onUnlock).toHaveBeenCalled();
  });

  it('← / → tuşlarıyla programlar arasında gezinir, yazı alanındayken değil', () => {
    const onIndex = vi.fn();
    render(
      <>
        <input aria-label="yazı" />
        <Results result={result} courses={[course]} index={1} onIndex={onIndex} />
      </>,
    );
    fireEvent.keyDown(document.body, { key: 'ArrowRight' });
    expect(onIndex).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(document.body, { key: 'ArrowLeft' });
    expect(onIndex).toHaveBeenLastCalledWith(0);
    onIndex.mockClear();
    fireEvent.keyDown(screen.getByLabelText('yazı'), { key: 'ArrowRight' });
    expect(onIndex).not.toHaveBeenCalled();
  });
});
