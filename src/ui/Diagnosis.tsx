import type { Diagnosis } from '../solver/diagnose.ts';
import { slotsSentence } from './format.ts';

interface Props {
  diagnosis: Diagnosis;
  maxConflictHours: number;
  onAllowConflicts(hours: number): void;
}

export function DiagnosisPanel({ diagnosis, maxConflictHours, onAllowConflicts }: Props) {
  const MAX = 6; // Tercihler panelindeki en büyük değer
  const next = maxConflictHours + 1;
  return (
    <section className="diagnosis" aria-live="polite">
      <h2>
        {maxConflictHours === 0
          ? 'Bu derslerle çakışmasız program yok'
          : `${maxConflictHours} saate kadar çakışmayla da program yok`}
      </h2>
      <ul>
        {diagnosis.unplaceable.map((c) => (
          <li key={c}>
            {c} tercihlerine uyan hiçbir section'a yerleşemiyor (boş gün, en erken saat ya da sabitleme
            yüzünden).
          </li>
        ))}
        {diagnosis.blockingPairs.map((p) => (
          <li key={`${p.a}-${p.b}`}>{`${p.a} ve ${p.b} her durumda ${slotsSentence(p.slots)} çakışıyor.`}</li>
        ))}
      </ul>
      {diagnosis.dropSuggestions.some((s) => s.resultingCount > 0) && (
        <>
          <h3>Şunu denersen</h3>
          <ul>
            {diagnosis.dropSuggestions
              .filter((s) => s.resultingCount > 0)
              .map((s) => (
                <li key={s.courseCode}>
                  {`${s.courseCode}${s.required ? ' (zorunlu)' : ''} bırakılırsa ${s.resultingCount} program var.`}
                </li>
              ))}
          </ul>
        </>
      )}
      <p className="muted">Alttan ders gibi durumlarda danışman onayıyla çakışmalı kayıt mümkün olabilir.</p>
      {next <= MAX && (
        <button type="button" className="primary" onClick={() => onAllowConflicts(next)}>
          {next} saat çakışmaya izin ver
        </button>
      )}
    </section>
  );
}
