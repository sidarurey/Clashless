import { useEffect } from 'react';

/**
 * Bileşen açıkken ekranın kararmasını önler (Screen Wake Lock). Tarayıcı desteklemiyorsa ya da izin vermezse sessizce
 * geçer. Sekme arka plana gidince tarayıcı kilidi bırakır; sayfa yeniden görünür olunca yeniden istenir.
 */
export function useWakeLock(): void {
  useEffect(() => {
    if (!('wakeLock' in navigator) || !navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null;
    let active = true;
    const request = async () => {
      try {
        const next = await navigator.wakeLock.request('screen');
        if (active) lock = next;
        else void Promise.resolve(next.release()).catch(() => {});
      } catch {
        /* izin yok ya da desteklenmiyor: ekran normal davranır */
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') void request();
    };
    void request();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisible);
      if (lock) void Promise.resolve(lock.release()).catch(() => {});
    };
  }, []);
}
