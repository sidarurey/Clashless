import { useId, useState } from 'react';
import type { SavedPlan } from '../state/store.ts';

interface Props {
  plans: SavedPlan[];
  canSave: boolean;
  onSave(name: string): void;
  onLoad(name: string): void;
  onDelete(name: string): void;
}

/** Adlandırılmış planlar: A planı, B planı… Kayıt günü aralarında tek tıkla geçiş. */
export function Plans({ plans, canSave, onSave, onLoad, onDelete }: Props) {
  const id = useId();
  const [name, setName] = useState('');
  return (
    <section className="plans" aria-label="Planlarım">
      <h2 className="plans-title">Planlarım</h2>
      {plans.length > 0 && (
        <ul className="chips">
          {plans.map((p) => (
            <li key={p.name} className="plan-chip">
              <button type="button" className="chip" onClick={() => onLoad(p.name)}>
                {p.name}
              </button>
              <button
                type="button"
                className="icon"
                aria-label={`${p.name} planını sil`}
                onClick={() => onDelete(p.name)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {canSave && (
        <form
          className="plans-save"
          onSubmit={(e) => {
            e.preventDefault();
            const n = name.trim();
            if (!n) return;
            onSave(n);
            setName('');
          }}
        >
          <label htmlFor={id} className="sr-only">
            Plan adı
          </label>
          <input
            id={id}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ör. A planı"
            maxLength={40}
          />
          <button type="submit" className="chip" aria-label="Planı kaydet" disabled={!name.trim()}>
            Kaydet
          </button>
        </form>
      )}
    </section>
  );
}
