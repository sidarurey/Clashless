import { useState } from 'react';

const KEY = 'clashless:yazi';
export const TEXT_SIZES = 3;

const read = (): number => {
  try {
    const n = Number(localStorage.getItem(KEY));
    return Number.isInteger(n) && n >= 0 && n < TEXT_SIZES ? n : 0;
  } catch {
    return 0;
  }
};

/** Kayıt modunda yazı boyutu kademesi (0–2), bu cihazda hatırlanır; depolama kapalıysa yalnız bu oturumda. */
export function useTextSize(): [number, (n: number) => void] {
  const [size, setSize] = useState(read);
  const set = (n: number) => {
    const next = Math.min(TEXT_SIZES - 1, Math.max(0, n));
    setSize(next);
    try {
      localStorage.setItem(KEY, String(next));
    } catch {
      /* yok say */
    }
  };
  return [size, set];
}

/** Yazı boyutu ayarını siler ("Tümünü temizle"). */
export function clearTextSize(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* yok say */
  }
}
