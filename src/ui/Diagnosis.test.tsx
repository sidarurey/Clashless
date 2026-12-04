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
  };

  it('nedenleri ve önerileri açıklar', () => {
    render(<DiagnosisPanel diagnosis={diagnosis} maxConflictHours={0} onAllowConflicts={() => {}} />);
    expect(screen.getByText("CMPE 331 ve EEEN 103 her durumda Salı 10:00'da çakışıyor.")).toBeInTheDocument();
    expect(screen.getByText('CMPE 411 bırakılırsa 3 program var.')).toBeInTheDocument();
    expect(screen.getByText('EEEN 103 (zorunlu) bırakılırsa 2 program var.')).toBeInTheDocument();
    expect(screen.getByText(/MATH 101 tercihlerine uyan hiçbir section'a yerleşemiyor/)).toBeInTheDocument();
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
