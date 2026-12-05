import { useEffect, useState } from 'react';

const KEY = 'clashless:install-hint';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
}

const dismissed = () => {
  try {
    return localStorage.getItem(KEY) === 'kapat';
  } catch {
    return false;
  }
};
const standalone = () =>
  (typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches) ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent);

/**
 * "Uygulama olarak yükle" ipucu: Android/Chrome'da tarayıcının yükleme penceresi, iPhone'da
 * Paylaş → Ana Ekrana Ekle tarifi. Kapatılınca bir daha gösterilmez; yüklüyse hiç görünmez.
 */
export function InstallHint() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(() => dismissed() || standalone());

  useEffect(() => {
    const on = (e: Event) => {
      e.preventDefault();
      setPromptEvent(e as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', on);
    return () => window.removeEventListener('beforeinstallprompt', on);
  }, []);

  const close = () => {
    setHidden(true);
    try {
      localStorage.setItem(KEY, 'kapat');
    } catch {
      // depolama kapalı: yalnızca bu oturumda gizle
    }
  };

  if (hidden || (!promptEvent && !isIos())) return null;
  return (
    <p className="note install-hint" role="status">
      {promptEvent ? (
        <>
          Clashless'ı telefonuna uygulama olarak ekle; kayıt günü tek dokunuşla açılır, internetsiz de
          çalışır.{' '}
          <button
            type="button"
            className="link"
            onClick={async () => {
              await promptEvent.prompt();
              close();
            }}
          >
            Yükle
          </button>
        </>
      ) : (
        <>
          iPhone'da uygulama gibi kullanmak için: Safari'de <b>Paylaş</b> düğmesi → <b>Ana Ekrana Ekle</b>.
        </>
      )}{' '}
      <button type="button" className="link" onClick={close}>
        Kapat
      </button>
    </p>
  );
}
