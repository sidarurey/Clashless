import { course, sec } from '../test-data/courses.ts';
import { diagnose } from './diagnose.ts';
import { DEFAULT_PREFS, type CartItem } from './solve.ts';

const X = course('X 101', [sec('X 101', '01', [[1, [10]]])]);
const Y = course('Y 101', [sec('Y 101', '01', [[1, [10]]])]);
const Z = course('Z 101', [sec('Z 101', '01', [[3, [10]]]), sec('Z 101', '02', [[1, [10]]])]);
const item = (courseCode: string, required: boolean): CartItem => ({
  courseCode,
  required,
  allowCrossLab: false,
});

describe('diagnose', () => {
  it('her durumda çakışan ders çiftini ve saatini bulur', () => {
    const d = diagnose({
      courses: [X, Y],
      cart: [item('X 101', false), item('Y 101', false)],
      prefs: DEFAULT_PREFS,
    });
    expect(d.blockingPairs).toEqual([{ a: 'X 101', b: 'Y 101', slots: [{ day: 1, hour: 10 }] }]);
    expect(d.dropSuggestions).toEqual([
      { courseCode: 'X 101', resultingCount: 1, required: false },
      { courseCode: 'Y 101', resultingCount: 1, required: false },
    ]);
  });

  it('başka şubesi çakışmayan dersi engelleyici saymaz', () => {
    const d = diagnose({
      courses: [X, Z],
      cart: [item('X 101', true), item('Z 101', true)],
      prefs: DEFAULT_PREFS,
    });
    expect(d.blockingPairs).toEqual([]);
  });

  it('zorunlu dersleri de önerir ama zorunlu olarak işaretler', () => {
    const d = diagnose({
      courses: [X, Y],
      cart: [item('X 101', true), item('Y 101', false)],
      prefs: DEFAULT_PREFS,
    });
    expect(d.dropSuggestions.map((s) => [s.courseCode, s.required])).toEqual([
      ['X 101', true],
      ['Y 101', false],
    ]);
  });

  it('boş sepette boş açıklama', () => {
    expect(diagnose({ courses: [X], cart: [], prefs: DEFAULT_PREFS })).toEqual({
      blockingPairs: [],
      dropSuggestions: [],
      unplaceable: [],
      unplaceableReasons: {},
      prefSuggestions: [],
      comboSuggestions: [],
    });
  });

  it('tercihler yüzünden hiç seçeneği kalmayan dersi bildirir', () => {
    const d = diagnose({
      courses: [X],
      cart: [item('X 101', true)],
      prefs: { ...DEFAULT_PREFS, freeDays: [1] },
    });
    expect(d.unplaceable).toEqual(['X 101']);
  });
});
