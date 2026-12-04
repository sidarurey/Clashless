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
