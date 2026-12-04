import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { PreferencesPanel } from './Preferences.tsx';

describe('PreferencesPanel', () => {
  it('boş gün seçer', async () => {
    const onChange = vi.fn();
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Cuma' }));
    expect(onChange).toHaveBeenCalledWith({ freeDays: [4] });
  });

  it('en erken saati seçer', async () => {
    const onChange = vi.fn();
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText('En erken ders'), '10');
    expect(onChange).toHaveBeenCalledWith({ earliestHour: 10 });
  });

  it('izin verilen çakışma saatini değiştirir', async () => {
    const onChange = vi.fn();
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText('İzin verilen çakışma'), '2');
    expect(onChange).toHaveBeenCalledWith({ maxConflictHours: 2 });
  });

  it('Pazartesi ve Pazar karışmasın diye Pzt kısaltmasını kullanır', () => {
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={() => {}} />);
    expect(screen.getByText('Pzt')).toBeInTheDocument();
  });
});

describe('PreferencesPanel — yeni tercihler', () => {
  it('öğle arası ve az gün', async () => {
    const onChange = vi.fn();
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    await userEvent.click(screen.getByRole('checkbox', { name: /Öğle arası/ }));
    expect(onChange).toHaveBeenCalledWith({ lunchBreak: true });
    await userEvent.click(screen.getByRole('checkbox', { name: /Kampüse daha az gün/ }));
    expect(onChange).toHaveBeenCalledWith({ fewerDays: true });
  });

  it('meşgul saat ekler ve siler', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText('Meşgul gün'), '1');
    await userEvent.selectOptions(screen.getByLabelText('Meşgul başlangıç'), '13');
    await userEvent.selectOptions(screen.getByLabelText('Meşgul bitiş'), '15');
    await userEvent.click(screen.getByRole('button', { name: 'Meşgul saat ekle' }));
    expect(onChange).toHaveBeenCalledWith({ blocked: [{ day: 1, from: 13, to: 15 }] });
    rerender(
      <PreferencesPanel
        prefs={{ ...DEFAULT_PREFS, blocked: [{ day: 1, from: 13, to: 15 }] }}
        onChange={onChange}
      />,
    );
    expect(screen.getByText('Salı 13:00–15:50')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salı 13:00–15:50 meşgul saatini kaldır' }));
    expect(onChange).toHaveBeenLastCalledWith({ blocked: [] });
  });
});
