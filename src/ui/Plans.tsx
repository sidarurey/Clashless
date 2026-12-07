import { useId, useState } from 'react';
import { plansFromFile, plansToFile } from '../state/planFile.ts';
import type { SavedPlan } from '../state/store.ts';
import { download, readText } from './files.ts';

interface Props {
  plans: SavedPlan[];
  canSave: boolean;
  onSave(name: string): void;
  onLoad(name: string): void;
  onDelete(name: string): void;
  /** K-080: planı kopyala ("A planı (kopya)") */
  onCopy?(name: string): void;
  /** Dosyadan okunan planlar (aynı adlı plan yenisiyle değişir) */
  onImport?(plans: SavedPlan[]): void;
}

/** Adlandırılmış planlar: A planı, B planı… Kayıt günü aralarında tek tıkla geçiş. */
export function Plans({ plans, canSave, onSave, onLoad, onDelete, onImport, onCopy }: Props) {
  const id = useId();
  const fileId = useId();
  const hintId = useId();
  const [name, setName] = useState('');
  const [fileError, setFileError] = useState('');
  return (
    <section className="plans" aria-label="Planlarım">
      <h2 className="plans-title">Planlarım</h2>
      {plans.length > 0 && (
        <ul className="chips">
          {plans.map((p) => (
            <li key={p.name} className="plan-chip">
              <button type="button" className="chip plan-name" title={p.name} onClick={() => onLoad(p.name)}>
                {p.name}
              </button>
              {onCopy && (
                <button
                  type="button"
                  className="icon"
                  aria-label={`${p.name} planını kopyala`}
                  onClick={() => onCopy(p.name)}
                >
                  ⧉
                </button>
              )}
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
      {canSave &&
        (() => {
          const taken = plans.some((p) => p.name === name.trim());
          return (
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
                aria-describedby={taken ? hintId : undefined}
              />
              <button type="submit" className="chip" aria-label="Planı kaydet" disabled={!name.trim()}>
                Kaydet
              </button>
              {taken && (
                <p id={hintId} className="small warn">
                  Bu adla bir plan var; kaydedersen üzerine yazılır.
                </p>
              )}
            </form>
          );
        })()}
      <div className="plans-file">
        {plans.length > 0 && (
          <button
            type="button"
            className="link"
            onClick={() =>
              download(new Blob([plansToFile(plans)], { type: 'application/json' }), 'clashless-planlar.json')
            }
          >
            Planları dosyaya kaydet
          </button>
        )}
        {onImport && (
          <>
            <label htmlFor={fileId} className="link">
              Dosyadan plan yükle
            </label>
            <input
              id={fileId}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              onChange={async (e) => {
                const input = e.currentTarget;
                const file = input.files?.[0];
                input.value = '';
                if (!file) return;
                const read = plansFromFile(await readText(file).catch(() => ''));
                if (!read) {
                  setFileError('Bu dosya bir Clashless plan dosyası değil.');
                  return;
                }
                setFileError('');
                onImport(read);
              }}
            />
          </>
        )}
      </div>
      {fileError && (
        <p className="warn" role="alert">
          {fileError}
        </p>
      )}
    </section>
  );
}
