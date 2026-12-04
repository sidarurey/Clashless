import { useEffect, useMemo, useRef, useState } from 'react';
import { compute, type SolveOutput } from './compute.ts';
import type { SolveRequest } from './solve.ts';

export interface SolverState extends Partial<SolveOutput> {
  running: boolean;
}

function requestKey(req: SolveRequest | null): string {
  if (!req) return '';
  return JSON.stringify([req.courses.length, req.courses[0]?.code, req.cart, req.prefs, req.limit]);
}

/** Çözücüyü Web Worker'da çalıştırır; eski isteklerin cevaplarını yok sayar. Worker yoksa eşzamanlı çalışır. */
export function useSolver(req: SolveRequest | null): SolverState {
  const [state, setState] = useState<SolverState>({ running: false });
  const workerRef = useRef<Worker | null>(null);
  const seq = useRef(0);
  const key = requestKey(req);
  const reqRef = useRef(req);
  reqRef.current = req;

  const worker = useMemo(() => {
    if (typeof Worker === 'undefined') return null;
    try {
      return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    workerRef.current = worker;
    return () => worker?.terminate();
  }, [worker]);

  useEffect(() => {
    const current = reqRef.current;
    if (!current) {
      setState({ running: false });
      return;
    }
    const id = ++seq.current;
    setState((s) => ({ ...s, running: true }));
    const w = workerRef.current;
    if (!w) {
      const out = compute(current);
      if (id === seq.current) setState({ ...out, running: false });
      return;
    }
    const onMessage = (e: MessageEvent<SolveOutput & { id: number }>) => {
      if (e.data.id !== seq.current) return;
      const { id: _ignored, ...out } = e.data;
      void _ignored;
      setState({ ...out, running: false });
    };
    w.addEventListener('message', onMessage);
    w.postMessage({ id, req: current });
    return () => w.removeEventListener('message', onMessage);
  }, [key]);

  return req ? state : { running: false };
}
