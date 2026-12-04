import { useEffect, useState } from 'react';
import { parseTerm, type Term } from './schema.ts';

export interface TermState {
  term?: Term;
  error?: string;
  loading: boolean;
  /** Veri ağdan değil bu cihazdaki önbellekten geldi (internet yok ya da çok yavaş). */
  fromCache?: boolean;
}

/** Service worker önbellekten verdiği yanıtlara bu başlığı ekler (vite.config.ts). */
export const CACHE_HEADER = 'x-clashless-cache';

export const offlineMessage = (e: unknown): string =>
  e instanceof TypeError
    ? 'İnternet yok ve bu dönemin verisi bu cihazda daha önce açılmamış. Bağlanınca tekrar dene.'
    : e instanceof Error
      ? e.message
      : String(e);

export function useTerm(termId: string): TermState {
  const [state, setState] = useState<TermState>({ loading: Boolean(termId) });
  useEffect(() => {
    if (!termId) {
      setState({ loading: false });
      return;
    }
    let cancelled = false;
    setState({ loading: true });
    (async () => {
      try {
        const res = await fetch(`/data/${termId}.json`, { cache: 'no-store' }); // tarayıcı HTTP önbelleği değil: ağ ya da (işaretli) SW önbelleği
        if (!res.ok) throw new Error(`Dönem verisi yüklenemedi (${res.status}).`);
        const fromCache = res.headers?.get?.(CACHE_HEADER) === '1';
        const term = parseTerm(await res.json());
        if (!cancelled) setState({ term, loading: false, ...(fromCache ? { fromCache } : {}) });
      } catch (e) {
        if (!cancelled) setState({ error: offlineMessage(e), loading: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [termId]);
  return termId ? state : { loading: false };
}
