import { STORAGE_KEY, useStore } from './store.ts';

/**
 * G-166: başka sekmede sepet/tercih değişince bu sekme de güncellenir (storage olayı yalnız öteki
 * sekmelerde tetiklenir). Döndürülen işlev dinlemeyi bırakır.
 */
export function startTabSync(): () => void {
  const on = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY && e.newValue !== null) void useStore.persist.rehydrate();
  };
  window.addEventListener('storage', on);
  return () => window.removeEventListener('storage', on);
}
