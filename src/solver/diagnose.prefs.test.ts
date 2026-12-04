import { course, sec } from '../test-data/courses.ts';
import { diagnose } from './diagnose.ts';
import { DEFAULT_PREFS, type CartItem } from './solve.ts';

const item = (c: string): CartItem => ({ courseCode: c, required: true, allowCrossLab: false });
// İki ders ayrı ayrı öğle arasına uyuyor ama birlikte Salı 12 ve 13'ü dolduruyor.
const A = course('AA 101', [sec('AA 101', '01', [[1, [12]]])]);
const B = course('BB 101', [sec('BB 101', '01', [[1, [13]]])]);

describe('faz 3 I3 — tercih kaynaklı imkânsızlık', () => {
  it('öğle arası yüzünden program yoksa onu söyler ve kapatmayı önerir', () => {
    const d = diagnose({
      courses: [A, B],
      cart: [item('AA 101'), item('BB 101')],
      prefs: { ...DEFAULT_PREFS, lunchBreak: true },
    });
    expect(d.blockingPairs).toEqual([]);
    expect(d.prefSuggestions).toEqual([
      { label: 'Öğle arası tercihini kapat', change: { lunchBreak: false }, resultingCount: 1 },
    ]);
  });

  it('meşgul saat yüzünden yerleşemeyen dersin nedenini söyler', () => {
    const d = diagnose({
      courses: [A],
      cart: [item('AA 101')],
      prefs: { ...DEFAULT_PREFS, blocked: [{ day: 1, from: 12, to: 12 }] },
    });
    expect(d.unplaceable).toEqual(['AA 101']);
    expect(d.unplaceableReasons['AA 101']).toEqual(['meşgul saatlerin']);
    expect(d.prefSuggestions[0]).toMatchObject({ label: 'Meşgul saatleri kaldır', resultingCount: 1 });
  });

  it('hariç tutulan section yüzünden yerleşemeyen ders', () => {
    const d = diagnose({
      courses: [A],
      cart: [{ ...item('AA 101'), excludedSectionIds: ['AA 101.01'] }],
      prefs: DEFAULT_PREFS,
    });
    expect(d.unplaceableReasons['AA 101']).toEqual(["hariç tuttuğun section'lar"]);
  });
});
