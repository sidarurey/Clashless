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
