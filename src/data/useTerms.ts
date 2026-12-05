import { useEffect, useState } from 'react';
import { CACHE_HEADER, offlineMessage } from './useTerm.ts';

export interface TermMeta {
  id: string;
  label: string;
  updatedAt: string;
  /** Örnek dönem (uydurma veri) */
  demo?: boolean;
}

export function useTerms(): { terms: TermMeta[]; error?: string; fromCache?: boolean } {
  const [state, setState] = useState<{ terms: TermMeta[]; error?: string; fromCache?: boolean }>({
    terms: [],
  });
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch('/data/terms.json', { cache: 'no-store' });
        if (!r.ok) throw new Error(`Dönem listesi yüklenemedi (${r.status}).`);
        const fromCache = r.headers?.get?.(CACHE_HEADER) === '1';
        const terms = (await r.json()) as TermMeta[];
        if (!cancelled) setState({ terms, ...(fromCache ? { fromCache } : {}) });
      } catch (e) {
        if (!cancelled) setState({ terms: [], error: offlineMessage(e) });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);
  return state;
}
