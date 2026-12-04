import { useEffect, useRef, useState } from 'react';
import { compute, type SolveOutput } from './compute.ts';
import type { SolveRequest } from './solve.ts';

export interface SolverState extends Partial<SolveOutput> {
  running: boolean;
}

function requestKey(req: SolveRequest | null): string {
  if (!req) return '';
  return JSON.stringify([req.courses.length, req.courses[0]?.code, req.cart, req.prefs, req.limit]);
}

function createWorker(): Worker | null {
  if (typeof Worker === 'undefined') return null;
  try {
    return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
}

/** Çözücüyü Web Worker'da çalıştırır; eski isteklerin cevaplarını yok sayar. Worker yoksa eşzamanlı çalışır. */
export function useSolver(req: SolveRequest | null): SolverState {
  const [state, setState] = useState<SolverState>({ running: false });
  const workerRef = useRef<Worker | null>(null);
  const seq = useRef(0);
  const key = requestKey(req);
  const reqRef = useRef(req);
  reqRef.current = req;

  // Worker efekt içinde oluşturulur: StrictMode'un temizle-yeniden kur döngüsünde kapanan worker yeniden yaratılır.
  /** undefined = henüz kurulmadı, null = kullanılamıyor (eşzamanlı yedek). */
  const [worker, setWorker] = useState<Worker | null | undefined>(undefined);
  useEffect(() => {
    const w = createWorker();
    workerRef.current = w;
    setWorker(w);
    return () => {
      w?.terminate();
      if (workerRef.current && workerRef.current !== w) workerRef.current.terminate(); // sonradan kurulan worker
      workerRef.current = null;
    };
  }, []);

  const busy = useRef(false);

  useEffect(() => {
    const current = reqRef.current;
    if (!current) {
      setState({ running: false });
      return;
    }
    if (worker === undefined) return; // worker kuruluyor; hazır olunca efekt yeniden çalışır
    const id = ++seq.current;
    setState((s) => ({ ...s, running: true }));
    if (worker === null) {
      const out = compute(current);
      if (id === seq.current) setState({ ...out, running: false });
      return;
    }
    if (busy.current) {
      // Eski hesaplama hâlâ sürüyor: sırada bekletmek yerine worker'ı kapatıp yenisini kur.
      busy.current = false;
      worker.terminate();
      const fresh = createWorker();
      workerRef.current = fresh;
      setWorker(fresh); // efekt yeni worker ile yeniden çalışır ve isteği gönderir
      return;
    }
    const onMessage = (e: MessageEvent<SolveOutput & { id: number }>) => {
      if (e.data.id !== seq.current) return;
      busy.current = false;
      const { id: _ignored, ...out } = e.data;
      void _ignored;
      setState({ ...out, running: false });
    };
    const onError = () => {
      // Worker çöktü: ana iş parçacığında hesaplamaya geç.
      busy.current = false;
      worker.terminate();
      workerRef.current = null;
      setWorker(null);
    };
    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    busy.current = true;
    worker.postMessage({ id, req: current });
    return () => {
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
    };
  }, [key, worker]);

  return req ? state : { running: false };
}
