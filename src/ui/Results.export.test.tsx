import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildOptions } from '../solver/options.ts';
import { CMPE351 } from '../test-data/courses.ts';
import { Results } from './Results.tsx';

const renderPng = vi.hoisted(() => vi.fn(async () => new Blob(['x'], { type: 'image/png' })));
vi.mock('../export/png.ts', async (orig) => ({
  ...(await orig<typeof import('../export/png.ts')>()),
  renderPng,
}));

const opt = buildOptions(CMPE351)[0]!;
const result = {
  schedules: [{ options: [opt], droppedCourses: [], conflictSlots: [], score: 1 }],
  truncated: false,
  elapsedMs: 1,
};

describe('Results — dışa aktarma', () => {
  it('danışman metnini panoya kopyalar', async () => {
    const user = userEvent.setup();
    render(
      <Results
        result={result}
        courses={[CMPE351]}
        index={0}
        onIndex={() => {}}
        termLabel="2026-2027 Bahar"
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Danışman için metni kopyala' }));
    expect(await navigator.clipboard.readText()).toContain('Ders programı planım (2026-2027 Bahar)');
    expect(screen.getByRole('button', { name: 'Kopyalandı' })).toBeInTheDocument();
  });

  it('programı PNG olarak indirir', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    Object.assign(URL, { createObjectURL: vi.fn(() => 'blob:x'), revokeObjectURL: vi.fn() });
    render(<Results result={result} courses={[CMPE351]} index={0} onIndex={() => {}} termLabel="Bahar" />);
    await userEvent.click(screen.getByRole('button', { name: 'Resim olarak indir (PNG)' }));
    // Dışa aktarma modülü düğmeye basınca yüklenir (dinamik import): sonucu bekle.
    await vi.waitFor(() => expect(renderPng).toHaveBeenCalled());
    await vi.waitFor(() => expect(click).toHaveBeenCalled());
    click.mockRestore();
  });
});
