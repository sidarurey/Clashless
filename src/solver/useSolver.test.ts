import { renderHook, waitFor } from '@testing-library/react';
import { course, sec } from '../test-data/courses.ts';
import { DEFAULT_PREFS } from './solve.ts';
import { useSolver } from './useSolver.ts';

const X = course('X 101', [sec('X 101', '01', [[1, [10]]])]);
const Y = course('Y 101', [sec('Y 101', '01', [[1, [10]]])]);
const item = (courseCode: string) => ({ courseCode, required: true, allowCrossLab: false });

describe('useSolver (Worker olmayan ortamda eşzamanlı yedek)', () => {
  it('sonuç üretir', async () => {
    const { result } = renderHook(() =>
      useSolver({ courses: [X], cart: [item('X 101')], prefs: DEFAULT_PREFS }),
    );
    await waitFor(() => expect(result.current.result?.schedules).toHaveLength(1));
    expect(result.current.diagnosis).toBeUndefined();
  });

  it('sonuç yoksa açıklama da üretir', async () => {
    const { result } = renderHook(() =>
      useSolver({ courses: [X, Y], cart: [item('X 101'), item('Y 101')], prefs: DEFAULT_PREFS }),
    );
    await waitFor(() => expect(result.current.diagnosis?.blockingPairs).toHaveLength(1));
  });

  it('istek yoksa boş durur', () => {
    const { result } = renderHook(() => useSolver(null));
    expect(result.current).toEqual({ running: false });
  });
});

describe('useSolver (Worker ile, StrictMode)', () => {
  class FakeWorker {
    terminated = false;
    private listeners: ((e: MessageEvent) => void)[] = [];
    addEventListener(_: string, fn: (e: MessageEvent) => void) {
      this.listeners.push(fn);
    }
    removeEventListener(_: string, fn: (e: MessageEvent) => void) {
      this.listeners = this.listeners.filter((x) => x !== fn);
    }
    async postMessage(msg: { id: number; req: Parameters<typeof import('./compute.ts').compute>[0] }) {
      if (this.terminated) return;
      const { compute } = await import('./compute.ts');
      const data = { id: msg.id, ...compute(msg.req) };
      setTimeout(() => {
        if (!this.terminated) this.listeners.forEach((fn) => fn({ data } as MessageEvent));
      }, 0);
    }
    terminate() {
      this.terminated = true;
    }
  }

  afterEach(() => vi.unstubAllGlobals());

  it('StrictMode çift efekt çalıştırmasında da sonuç döner', async () => {
    vi.stubGlobal('Worker', FakeWorker);
    const { StrictMode, createElement } = await import('react');
    const { result } = renderHook(
      () => useSolver({ courses: [X], cart: [item('X 101')], prefs: DEFAULT_PREFS }),
      { wrapper: ({ children }) => createElement(StrictMode, null, children) },
    );
    await waitFor(() => expect(result.current.result?.schedules).toHaveLength(1));
  });
});

describe('useSolver — hata ve iptal (faz 2 I2)', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('worker çökerse eşzamanlı hesaplamaya düşer ve sonuç verir', async () => {
    class CrashingWorker {
      private errs: ((e: Event) => void)[] = [];
      addEventListener(type: string, fn: (e: Event) => void) {
        if (type === 'error') this.errs.push(fn);
      }
      removeEventListener() {}
      postMessage() {
        setTimeout(() => this.errs.forEach((f) => f(new Event('error'))), 0);
      }
      terminate() {}
    }
    vi.stubGlobal('Worker', CrashingWorker);
    const { result } = renderHook(() =>
      useSolver({ courses: [X], cart: [item('X 101')], prefs: DEFAULT_PREFS }),
    );
    await waitFor(() => expect(result.current.result?.schedules).toHaveLength(1));
  });

  it('hesaplama sürerken running true; yeni istek gelince eski worker kapatılır', async () => {
    const instances: { terminated: boolean }[] = [];
    class SlowWorker {
      terminated = false;
      constructor() {
        instances.push(this);
      }
      addEventListener() {}
      removeEventListener() {}
      postMessage() {}
      terminate() {
        this.terminated = true;
      }
    }
    vi.stubGlobal('Worker', SlowWorker);
    let req = { courses: [X], cart: [item('X 101')], prefs: DEFAULT_PREFS };
    const { result, rerender } = renderHook(() => useSolver(req));
    await waitFor(() => expect(result.current.running).toBe(true));
    req = { ...req, prefs: { ...DEFAULT_PREFS, minimizeGaps: false } };
    rerender();
    await waitFor(() => expect(instances.some((w) => w.terminated)).toBe(true));
    expect(result.current.running).toBe(true);
  });
});
