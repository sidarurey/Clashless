import { useEffect, useState } from 'react';
import { parseTerm, type Term } from './schema.ts';

export interface TermState {
  term?: Term;
  error?: string;
  loading: boolean;
}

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
        const res = await fetch(`/data/${termId}.json`);
        if (!res.ok) throw new Error(`Dönem verisi yüklenemedi (${res.status}).`);
        const term = parseTerm(await res.json());
        if (!cancelled) setState({ term, loading: false });
      } catch (e) {
        if (!cancelled) setState({ error: e instanceof Error ? e.message : String(e), loading: false });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [termId]);
  return termId ? state : { loading: false };
}
