import { useState } from 'react';
import { clearRegistrationMarks, registrationMarkTerms } from '../state/deviceData.ts';

interface Props {
  planCount: number;
  favoriteCount: number;
  /** "Bu cihazda hatırla" ile saklanan ders durumu var mı */
  rememberedStatus: boolean;
  onClearPlans(): void;
  onClearFavorites(): void;
  onClearStatus(): void;
  /** Silme geri alınabiliyorsa (planlar, favoriler) burada da gösterilir: alt bilgide kullanıcı ana bildirimi görmez */
  undoLabel?: string;
  onUndo?(): void;
}

/** Cihazdaki verilerim: bu tarayıcıda ne saklandığı ve her birini ayrı silme. Sunucuya hiçbir şey gitmez. */
export function DeviceData({
  planCount,
  favoriteCount,
  rememberedStatus,
  onClearPlans,
  onClearFavorites,
  onClearStatus,
  undoLabel,
  onUndo,
}: Props) {
  const [open, setOpen] = useState(false);
  const [markTerms, setMarkTerms] = useState<string[]>([]);
  const rows: { label: string; value: string; deleteLabel: string; onDelete?: () => void }[] = [
    {
      label: 'Kayıtlı planlar',
      value: planCount ? String(planCount) : 'yok',
      deleteLabel: 'Kayıtlı planları sil',
      onDelete: planCount ? onClearPlans : undefined,
    },
    {
      label: 'Favori programlar',
      value: favoriteCount ? String(favoriteCount) : 'yok',
      deleteLabel: 'Favori programları sil',
      onDelete: favoriteCount ? onClearFavorites : undefined,
    },
    {
      label: 'Kayıt günü işaretleri',
      value: markTerms.length ? `${markTerms.length} dönem` : 'yok',
      deleteLabel: 'Kayıt günü işaretlerini sil',
      onDelete: markTerms.length
        ? () => {
            clearRegistrationMarks();
            setMarkTerms(registrationMarkTerms());
          }
        : undefined,
    },
    {
      label: 'Hatırlanan ders durumu',
      value: rememberedStatus ? 'var' : 'yok',
      deleteLabel: 'Hatırlanan ders durumunu sil',
      onDelete: rememberedStatus ? onClearStatus : undefined,
    },
  ];
  return (
    <details
      className="device-data"
      onToggle={(e) => {
        const isOpen = (e.currentTarget as HTMLDetailsElement).open;
        setOpen(isOpen);
        if (isOpen) setMarkTerms(registrationMarkTerms());
      }}
    >
      <summary>Cihazdaki verilerim</summary>
      {/* Kapalıyken içerik çizilmez: ana sayfadaki "Geri al" ve "Favori" düğmeleriyle karışmasın. */}
      {open && (
        <>
          <ul>
            {rows.map((r) => (
              <li key={r.label}>
                <span>{`${r.label}: ${r.value}`}</span>
                {r.onDelete && (
                  <button type="button" className="link" aria-label={r.deleteLabel} onClick={r.onDelete}>
                    Sil
                  </button>
                )}
              </li>
            ))}
          </ul>
          {undoLabel && onUndo && (
            <p className="note undo">
              {undoLabel}{' '}
              <button type="button" className="link" onClick={onUndo}>
                Geri al
              </button>
            </p>
          )}
          <p className="muted small">
            Sepet ve tercihler de bu tarayıcıda saklanır. Hepsi yalnız bu cihazdadır; Clashless sunucusuna
            gitmez.
          </p>
        </>
      )}
    </details>
  );
}
