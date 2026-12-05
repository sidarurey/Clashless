// Telefonda rahat kullanım (A grubu).
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { MobileNav } from './MobileNav.tsx';
import { PreferencesPanel } from './Preferences.tsx';
import { prefsSummary } from './prefsSummary.ts';

describe('MobileNav', () => {
  it('program sayısını gösterir ve bölüme kaydırır', async () => {
    const go = vi.fn();
    render(<MobileNav cartCount={3} programCount={11} running={false} onGo={go} />);
    expect(screen.getByRole('navigation', { name: 'Bölümler' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /Program.*11/ }));
    expect(go).toHaveBeenCalledWith('program');
    await userEvent.click(screen.getByRole('button', { name: /Dersler.*3/ }));
    expect(go).toHaveBeenCalledWith('dersler');
    await userEvent.click(screen.getByRole('button', { name: /Tercihler/ }));
    expect(go).toHaveBeenCalledWith('tercihler');
  });
  it('hesaplanırken "…" gösterir', () => {
    render(<MobileNav cartCount={3} programCount={null} running onGo={() => {}} />);
    expect(screen.getByRole('button', { name: /Program/ })).toHaveTextContent('…');
  });
});

describe('Tercihler katlanabilir', () => {
  it('özet seçili tercihleri yazar', () => {
    expect(prefsSummary(DEFAULT_PREFS)).toBe('boşlukları azalt');
    expect(
      prefsSummary({
        ...DEFAULT_PREFS,
        freeDays: [4],
        earliestHour: 10,
        lunchBreak: true,
        blocked: [{ day: 1, from: 13, to: 14 }],
      }),
    ).toBe("Cuma boş · 10:00'dan önce yok · boşlukları azalt · öğle arası · 1 meşgul saat");
  });
  it('kapatılıp açılabilir; kapalıyken özet görünür', () => {
    render(
      <PreferencesPanel
        prefs={{ ...DEFAULT_PREFS, freeDays: [4] }}
        onChange={() => {}}
        defaultOpen={false}
      />,
    );
    const details = document.querySelector('details.prefs-box') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    expect(details.querySelector('summary')).toHaveTextContent('Cuma boş');
    fireEvent.click(details.querySelector('summary')!);
    expect(details.open).toBe(true);
  });
});
