import { Component, type ReactNode } from 'react';
import { STORAGE_KEY } from '../state/store.ts';

interface State {
  failed: boolean;
}

/** Beklenmeyen bir hata beyaz ekran bırakmasın: açıklama ve kayıtlı verileri sıfırlama seçeneği göster. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="app crash" role="alert">
        <h1 className="brand">Clashless</h1>
        <p>Bir şeyler ters gitti. Sayfayı yenilemeyi dene.</p>
        <p className="muted small">
          Sorun sürerse bu cihazdaki kayıtlı sepet, tercih ve planlar bozulmuş olabilir; sıfırlamak sorunu
          çözer (ders durumun da silinir).
        </p>
        <p>
          <button type="button" onClick={() => window.location.reload()}>
            Sayfayı yenile
          </button>{' '}
          <button
            type="button"
            className="secondary"
            onClick={() => {
              try {
                localStorage.removeItem(STORAGE_KEY);
              } catch {
                // depolama kapalıysa sıfırlanacak bir şey yok
              }
              window.location.replace(window.location.pathname);
            }}
          >
            Kayıtlı verileri sıfırla
          </button>
        </p>
      </div>
    );
  }
}
