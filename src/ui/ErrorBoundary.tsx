import { Component, type ReactNode } from 'react';
import { STORAGE_KEY } from '../state/store.ts';
import { errorDetail } from './errorDetail.ts';

interface State {
  failed: boolean;
  detail: string;
  copied: boolean;
}

/** Beklenmeyen bir hata beyaz ekran bırakmasın: açıklama ve kayıtlı verileri sıfırlama seçeneği göster. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false, detail: '', copied: false };

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { failed: true, detail: errorDetail(error) };
  }

  copyDetail = async () => {
    try {
      await navigator.clipboard.writeText(this.state.detail);
      this.setState({ copied: true });
    } catch {
      window.prompt('Bu metni kopyala:', this.state.detail);
    }
  };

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
        <p className="muted small">
          Sorunu birine iletirken hata ayrıntısını kopyalayıp gönderebilirsin: yalnız sürüm ve teknik mesaj
          içerir; ders durumun ve programın girmez.{' '}
          <button type="button" className="link" onClick={this.copyDetail}>
            Hata ayrıntısını kopyala
          </button>{' '}
          {this.state.copied && <span role="status">Kopyalandı</span>}
        </p>
      </div>
    );
  }
}
