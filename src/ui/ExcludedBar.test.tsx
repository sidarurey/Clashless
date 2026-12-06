// Dışarıda bırakılan section'lar: program olsun olmasın her zaman görünür, tek tek ya da hepsi geri alınır.
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ExcludedBar } from './ExcludedBar.tsx';

const items = [
  { courseCode: 'AA 101', sectionId: 'AA 101.01' },
  { courseCode: 'BB 102', sectionId: 'BB 102.02' },
];

describe('ExcludedBar', () => {
  it('dışarıda bırakılanları açıklamayla listeler, tek tek ve hepsini geri alır', async () => {
    const onRestore = vi.fn();
    const onRestoreAll = vi.fn();
    render(<ExcludedBar items={items} onRestore={onRestore} onRestoreAll={onRestoreAll} />);
    const bar = screen.getByRole('region', { name: 'Dışarıda bıraktığın section’lar' });
    expect(bar).toHaveTextContent('Bu section’lar programlara konmuyor');
    await userEvent.click(screen.getByRole('button', { name: 'AA 101.01 geri al' }));
    expect(onRestore).toHaveBeenCalledWith('AA 101', 'AA 101.01');
    await userEvent.click(screen.getByRole('button', { name: 'Hepsini geri al' }));
    expect(onRestoreAll).toHaveBeenCalled();
  });

  it('dışarıda bırakılan yoksa hiçbir şey çizmez', () => {
    const { container } = render(<ExcludedBar items={[]} onRestore={() => {}} onRestoreAll={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });
});
