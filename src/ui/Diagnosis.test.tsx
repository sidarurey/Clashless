import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DiagnosisPanel } from './Diagnosis.tsx';

describe('DiagnosisPanel', () => {
  const diagnosis = {
    blockingPairs: [{ a: 'CMPE 331', b: 'EEEN 103', slots: [{ day: 1 as const, hour: 10 }] }],
    dropSuggestions: [
      { courseCode: 'CMPE 411', resultingCount: 3, required: false },
      { courseCode: 'EEEN 103', resultingCount: 2, required: true },
    ],
    unplaceable: ['MATH 101'],
    unplaceableReasons: { 'MATH 101': ['en erken saat sınırın'] },
    prefSuggestions: [],
  };

  it('nedenleri ve önerileri açıklar', () => {
    render(<DiagnosisPanel diagnosis={diagnosis} maxConflictHours={0} onAllowConflicts={() => {}} />);
    expect(screen.getByText("CMPE 331 ve EEEN 103 her durumda Salı 10:00'da çakışıyor.")).toBeInTheDocument();
    expect(screen.getByText('CMPE 411 bırakılırsa 3 program var.')).toBeInTheDocument();
    expect(screen.getByText('EEEN 103 (zorunlu) bırakılırsa 2 program var.')).toBeInTheDocument();
    expect(
      screen.getByText("MATH 101 hiçbir section'a yerleşemiyor: engelleyen en erken saat sınırın."),
    ).toBeInTheDocument();
  });

  it('çakışmaya izin ver düğmesi sınırı bir artırır', async () => {
    const onAllow = vi.fn();
    render(<DiagnosisPanel diagnosis={diagnosis} maxConflictHours={0} onAllowConflicts={onAllow} />);
    await userEvent.click(screen.getByRole('button', { name: '1 saat çakışmaya izin ver' }));
    expect(onAllow).toHaveBeenCalledWith(1);
  });

  it('çakışma izni en fazla 6 saate kadar artar ve başlık moda göre değişir', () => {
    render(<DiagnosisPanel diagnosis={diagnosis} maxConflictHours={6} onAllowConflicts={() => {}} />);
    expect(screen.queryByRole('button', { name: /çakışmaya izin ver/ })).toBeNull();
    expect(screen.getByText('6 saate kadar çakışmayla da program yok')).toBeInTheDocument();
  });
});

describe('DiagnosisPanel — tercih önerileri (faz 3 I3)', () => {
  const d = {
    blockingPairs: [],
    dropSuggestions: [],
    unplaceable: [],
    unplaceableReasons: {},
    prefSuggestions: [
      { label: 'Öğle arası tercihini kapat', change: { lunchBreak: false }, resultingCount: 4 },
    ],
  };
  it('başlık tercihlerden bahseder, çakışma düğmesi çıkmaz, öneri uygulanır', async () => {
    const onPrefs = vi.fn();
    render(
      <DiagnosisPanel
        diagnosis={d}
        maxConflictHours={0}
        onAllowConflicts={() => {}}
        onChangePrefs={onPrefs}
      />,
    );
    expect(screen.getByText('Tercihlerinle program çıkmıyor')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /çakışmaya izin ver/ })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Öğle arası tercihini kapat (4 program)' }));
    expect(onPrefs).toHaveBeenCalledWith({ lunchBreak: false });
  });
  it('takılınca SSS bağlantısı (K-083)', () => {
    render(
      <DiagnosisPanel
        diagnosis={{
          blockingPairs: [],
          dropSuggestions: [],
          unplaceable: [],
          unplaceableReasons: {},
          prefSuggestions: [],
        }}
        maxConflictHours={0}
        onAllowConflicts={() => {}}
      />,
    );
    expect(screen.getByRole('link', { name: 'Program çıkmıyorsa ne yapabilirim?' })).toHaveAttribute(
      'href',
      '/sss.html#program-cikmiyor',
    );
  });
});
