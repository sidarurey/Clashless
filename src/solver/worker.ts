/// <reference lib="webworker" />
import { compute } from './compute.ts';
import type { SolveRequest } from './solve.ts';

self.onmessage = (e: MessageEvent<{ id: number; req: SolveRequest }>) => {
  const { id, req } = e.data;
  self.postMessage({ id, ...compute(req) });
};
