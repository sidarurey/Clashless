import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { PreferencesPanel } from './Preferences.tsx';
import { prefsSummary } from './prefsSummary.ts';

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
    expect(screen.getByText('Salı 13:00–16:00')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Salı 13:00–16:00 meşgul saatini kaldır' }));
    expect(onChange).toHaveBeenLastCalledWith({ blocked: [] });
  });
});

describe('PreferencesPanel — hafta sonu', () => {
  it('dönemde hafta sonu dersi yoksa Boş kalsın yalnız hafta içini gösterir', () => {
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={() => {}} />);
    const group = screen.getByRole('group', { name: 'Boş kalsın' });
    expect(within(group).getAllByRole('checkbox')).toHaveLength(5);
    expect(within(group).queryByRole('checkbox', { name: 'Cumartesi' })).toBeNull();
  });

  it('dönemde Cumartesi dersi varsa Cmt görünür ve seçilince boş gün olur', async () => {
    const onChange = vi.fn();
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} weekendDays={[5]} />);
    const group = screen.getByRole('group', { name: 'Boş kalsın' });
    expect(within(group).getAllByRole('checkbox')).toHaveLength(6);
    await userEvent.click(within(group).getByRole('checkbox', { name: 'Cumartesi' }));
    expect(onChange).toHaveBeenCalledWith({ freeDays: [5] });
  });
});

describe('PreferencesPanel — en geç ders', () => {
  it('en geç ders saati seçilir ve özet doğru ekle yazar', async () => {
    const onChange = vi.fn();
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    await userEvent.selectOptions(screen.getByLabelText('En geç ders'), "18:00'den sonra olmasın");
    expect(onChange).toHaveBeenCalledWith({ latestHour: 18 });
    expect(prefsSummary({ ...DEFAULT_PREFS, latestHour: 16 })).toBe("boşlukları azalt · 16:00'dan sonra yok");
  });
});

describe('PreferencesPanel — meşgul saat tekrarı', () => {
  it('zaten ekli ya da kapsanan saat yeniden eklenmez; düğme kapanır ve nedeni yazar', async () => {
    const onChange = vi.fn();
    render(
      <PreferencesPanel
        prefs={{ ...DEFAULT_PREFS, blocked: [{ day: 0, from: 13, to: 14 }] }}
        onChange={onChange}
      />,
    );
    // Varsayılan seçim Pazartesi 13:00–15:00 ile aynı
    const add = screen.getByRole('button', { name: 'Meşgul saat ekle' });
    expect(add).toBeDisabled();
    expect(screen.getByText('Bu saat zaten ekli.')).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Meşgul bitiş'), '15');
    expect(add).toBeEnabled();
    await userEvent.click(add);
    // Kapsanan eski blok yerine genişleyen yeni blok: liste tekrar içermez
    expect(onChange).toHaveBeenCalledWith({ blocked: [{ day: 0, from: 13, to: 15 }] });
  });

  it('daha önce yinelenmiş kayıtlar tek gösterilir', () => {
    render(
      <PreferencesPanel
        prefs={{
          ...DEFAULT_PREFS,
          blocked: [
            { day: 0, from: 13, to: 14 },
            { day: 0, from: 13, to: 14 },
            { day: 0, from: 13, to: 14 },
          ],
        }}
        onChange={() => {}}
      />,
    );
    expect(screen.getAllByText('Pazartesi 13:00–15:00')).toHaveLength(1);
  });
});

describe('PreferencesPanel — takvimden meşgul saat', () => {
  it('.ics dosyasındaki haftalık etkinlikleri meşgul saatlere ekler ve ne eklendiğini söyler', async () => {
    const onChange = vi.fn();
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    const ics = [
      'BEGIN:VCALENDAR',
      'BEGIN:VEVENT',
      'DTSTART:20270126T130000',
      'DTEND:20270126T150000',
      'RRULE:FREQ=WEEKLY',
      'END:VEVENT',
      'BEGIN:VEVENT',
      'DTSTART:20270127T100000',
      'DTEND:20270127T110000',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    await userEvent.upload(
      screen.getByLabelText('Takvimden içe aktar (.ics)'),
      new File([ics], 'takvim.ics'),
    );
    await waitFor(() => expect(onChange).toHaveBeenCalledWith({ blocked: [{ day: 1, from: 13, to: 14 }] }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      '1 haftalık meşgul saat eklendi; 1 tekrarlanmayan etkinlik atlandı.',
    );
  });
  it('her güne ayrı saat: açılır, seçim o güne yazılır (K-018)', async () => {
    const onChange = vi.fn();
    render(<PreferencesPanel prefs={DEFAULT_PREFS} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Her güne ayrı saat' }));
    await userEvent.selectOptions(screen.getByLabelText('Salı en erken'), '11');
    expect(onChange).toHaveBeenCalledWith({ dayHours: [{ day: 1, from: 11, to: null }] });
  });
});
