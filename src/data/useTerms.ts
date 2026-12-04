import { useEffect, useState } from 'react';

export interface TermMeta {
  id: string;
  label: string;
  updatedAt: string;
}

export function useTerms(): { terms: TermMeta[]; error?: string } {
  const [state, setState] = useState<{ terms: TermMeta[]; error?: string }>({ terms: [] });
  useEffect(() => {
    fetch('/data/terms.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Dönem listesi yüklenemedi (${r.status}).`))))
      .then((terms: TermMeta[]) => setState({ terms }))
      .catch((e: Error) => setState({ terms: [], error: e.message }));
  }, []);
  return state;
}
