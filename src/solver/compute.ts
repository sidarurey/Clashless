import { diagnose, type Diagnosis } from './diagnose.ts';
import { solve, type SolveRequest, type SolveResult } from './solve.ts';

export interface SolveOutput {
  result: SolveResult;
  diagnosis?: Diagnosis;
}

/** Çöz; program çıkmazsa nedenini de hesapla. Worker ve eşzamanlı yedek aynı fonksiyonu kullanır. */
export function compute(req: SolveRequest): SolveOutput {
  const result = solve(req);
  return result.schedules.length === 0 && req.cart.length > 0 && !result.timedOut
    ? { result, diagnosis: diagnose(req) }
    : { result };
}
