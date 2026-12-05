// Faz 3 M5: worker yedeği sağlamlığı.
import { renderHook, waitFor } from '@testing-library/react';
import { course, sec } from '../test-data/courses.ts';
import * as computeMod from './compute.ts';
import { DEFAULT_PREFS } from './solve.ts';
import { useSolver } from './useSolver.ts';

const X = course('XX 101', [sec('XX 101', '01', [[1, [10]]])]);
const req = {
  courses: [X],
  cart: [{ courseCode: 'XX 101', required: true, allowCrossLab: false }],
  prefs: DEFAULT_PREFS,
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useSolver M5', () => {
  it('worker bir kez çökerse yenisiyle tekrar dener (eşzamanlıya hemen düşmez)', async () => {
    let created = 0;
    class FlakyWorker {
      n = ++created;
      private l: Record<string, ((e: unknown) => void)[]> = {};
      addEventListener(t: string, fn: (e: unknown) => void) {
        (this.l[t] ??= []).push(fn);
      }
      removeEventListener(t: string, fn: (e: unknown) => void) {
        this.l[t] = (this.l[t] ?? []).filter((x) => x !== fn);
      }
      postMessage(msg: { id: number; req: typeof req }) {
        setTimeout(() => {
          if (this.n === 1) this.l.error?.forEach((fn) => fn(new Event('error')));
          else this.l.message?.forEach((fn) => fn({ data: { id: msg.id, ...computeMod.compute(msg.req) } }));
        }, 0);
      }
      terminate() {}
    }
    vi.stubGlobal('Worker', FlakyWorker);
    const spy = vi.spyOn(computeMod, 'compute');
    const { result } = renderHook(() => useSolver(req));
    await waitFor(() => expect(result.current.result?.schedules).toHaveLength(1));
    expect(created).toBe(2);
    // Sonuç ikinci worker'dan geldi: ana iş parçacığında hesaplanmadı (yalnızca sahte worker içinde 1 çağrı).
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('messageerror da çökme gibi ele alınır', async () => {
    let created = 0;
    class BadMessages {
      constructor() {
        created++;
      }
      private l: Record<string, ((e: unknown) => void)[]> = {};
      addEventListener(t: string, fn: (e: unknown) => void) {
        (this.l[t] ??= []).push(fn);
      }
      removeEventListener() {}
      postMessage() {
        setTimeout(() => this.l.messageerror?.forEach((fn) => fn(new Event('messageerror'))), 0);
      }
      terminate() {}
    }
    vi.stubGlobal('Worker', BadMessages);
    const { result } = renderHook(() => useSolver(req));
    await waitFor(() => expect(result.current.result?.schedules).toHaveLength(1)); // iki denemeden sonra eşzamanlı
    expect(created).toBe(2);
  });

  it('eşzamanlı hesaplama hata verirse uygulama çökmez, hata durumu döner', async () => {
    vi.spyOn(computeMod, 'compute').mockImplementation(() => {
      throw new Error('boom');
    });
    const { result } = renderHook(() => useSolver(req));
    await waitFor(() => expect(result.current.error).toMatch(/hesaplanamadı/));
    expect(result.current.running).toBe(false);
  });
});
