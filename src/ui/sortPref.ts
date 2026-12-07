import { SORT_LABELS, type SortKey } from '../solver/stats.ts';

/** G-051: sıralama seçimi cihazda hatırlanır (kişisel veri değil). */
export const SORT_STORAGE = 'clashless:siralama';

export function loadSortKey(): SortKey {
  try {
    const v = localStorage.getItem(SORT_STORAGE);
    return v && Object.hasOwn(SORT_LABELS, v) ? (v as SortKey) : 'puan';
  } catch {
    return 'puan';
  }
}

export function saveSortKey(k: SortKey): void {
  try {
    localStorage.setItem(SORT_STORAGE, k);
  } catch {
    /* depolama kapalı: yalnız bu oturum */
  }
}
