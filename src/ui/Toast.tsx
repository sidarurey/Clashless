export interface ToastMessage {
  text: string;
  action?: { label: string; run(): void };
}

/**
 * Tek bildirim yeri (kopyalandı, geri al, hata). Bölge hep DOM'da durur;
 * ekran okuyucular içerik değişince duyurur. aria-live yalnız burada.
 */
export function Toast({ message }: { message: ToastMessage | null }) {
  return (
    <div className="toast-region" role="status" aria-live="polite">
      {message && (
        <p className="toast undo">
          <span>{message.text}</span>
          {message.action && (
            <button type="button" className="link" onClick={message.action.run}>
              {message.action.label}
            </button>
          )}
        </p>
      )}
    </div>
  );
}
