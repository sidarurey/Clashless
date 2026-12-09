import type { Diagnosis } from '../solver/diagnose.ts';
import type { Preferences } from '../solver/solve.ts';
import { slotsSentence } from './format.ts';

interface Props {
  diagnosis: Diagnosis;
  maxConflictHours: number;
  onAllowConflicts(hours: number): void;
  onChangePrefs?(change: Partial<Preferences>): void;
  /** G-035: ders bırak + tercih değiştir önerisini uygula */
  onDropAndChange?(courseCode: string, change: Partial<Preferences>): void;
}

export function DiagnosisPanel({
  diagnosis,
  maxConflictHours,
  onAllowConflicts,
  onChangePrefs,
  onDropAndChange,
}: Props) {
  const prefOnly = diagnosis.blockingPairs.length === 0 && (diagnosis.prefSuggestions?.length ?? 0) > 0;
  const MAX = 6; // Tercihler panelindeki en büyük değer
  const next = maxConflictHours + 1;
  return (
    <section className="diagnosis">
      <h2>
        {prefOnly
          ? 'Tercihlerinle program çıkmıyor'
          : maxConflictHours === 0
            ? 'Bu derslerle çakışmasız program yok'
            : `${maxConflictHours} saate kadar çakışmayla da program yok`}
      </h2>
      {/* K-083: takılınca kısa yardım */}
      <p className="small">
        <a href="/sss.html#program-cikmiyor">Program çıkmıyorsa ne yapabilirim?</a>
      </p>
      <ul>
        {diagnosis.unplaceable.map((c) => (
          <li key={c}>
            {`${c} hiçbir section'a yerleşemiyor: engelleyen ${(diagnosis.unplaceableReasons?.[c] ?? ['tercihlerin']).join(', ')}.`}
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
                  {`${s.courseCode}${s.required ? ' (zorunlu)' : ''} bırakılırsa ${s.resultingCount >= 50 ? '50+' : s.resultingCount} program var.`}
                </li>
              ))}
          </ul>
        </>
      )}
      <p className="muted">Alttan ders gibi durumlarda danışman onayıyla çakışmalı kayıt mümkün olabilir.</p>
      {(diagnosis.prefSuggestions?.length ?? 0) > 0 && onChangePrefs && (
        <div className="chips pref-sugg">
          {diagnosis.prefSuggestions.map((p) => (
            <button key={p.label} type="button" className="chip" onClick={() => onChangePrefs(p.change)}>
              {`${p.label} (${p.resultingCount >= 50 ? '50+' : p.resultingCount} program)`}
            </button>
          ))}
        </div>
      )}
      {(diagnosis.comboSuggestions?.length ?? 0) > 0 && onChangePrefs && (
        <>
          <h3>İki değişiklikle</h3>
          <div className="chips pref-sugg" data-testid="combo-sugg">
            {diagnosis.comboSuggestions!.map((c) => (
              <button
                key={c.label}
                type="button"
                className="chip"
                onClick={() =>
                  c.dropCourse && onDropAndChange
                    ? onDropAndChange(c.dropCourse, c.change)
                    : onChangePrefs(c.change)
                }
                disabled={Boolean(c.dropCourse) && !onDropAndChange}
              >
                {`${c.label} (${c.resultingCount >= 50 ? '50+' : c.resultingCount} program)`}
              </button>
            ))}
          </div>
        </>
      )}
      {!prefOnly && next <= MAX && (
        <button type="button" className="primary" onClick={() => onAllowConflicts(next)}>
          {next} saat çakışmaya izin ver
        </button>
      )}
    </section>
  );
}
