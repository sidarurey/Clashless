// Link sürüm uyumu: daha önce paylaşılmış v1 linkleri, sonradan eklenen her alanla birlikte açılmaya devam etmeli.
// Bu linkler sabittir (elle üretildi); kodlayıcı değişse de değişmez. Yeni tercih eklenince beklenen değere
// varsayılanı eklenir, link metnine dokunulmaz.
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { decodeState } from './urlState.ts';

const known = new Set(['AA 101', 'BB 102']);

// İlk sürüm alanları: dönem, sepet (zorunlu, lab serbest, sabit), boş gün, en erken saat, boşluk.
const FIRST =
  'eyJ2IjoxLCJ0IjoiMjAyNi0yIiwiYyI6W3siayI6IkFBIDEwMSIsInIiOnRydWV9LHsiayI6IkJCIDEwMiIsInIiOmZhbHNlLCJ4Ijp0cnVlLCJwIjpbIkJCIDEwMi4wMSJdfV0sImYiOls0XSwiaCI6MTAsImciOnRydWV9';
// Sonraki alanlar: hariç tutulan section, çakışma izni, meşgul saat, öğle arası, az gün.
const SECOND =
  'eyJ2IjoxLCJ0IjoiMjAyNi0yIiwiYyI6W3siayI6IkFBIDEwMSIsInIiOnRydWUsImUiOlsiQUEgMTAxLjAyIl19XSwiZyI6ZmFsc2UsIm0iOjEsImIiOltbMSwxMywxNF1dLCJsIjp0cnVlLCJ3Ijp0cnVlfQ';
// Gelecekteki bir sürümün eklediği, bu sürümün tanımadığı alan ("zz") linki bozmamalı.
const FUTURE = 'eyJ2IjoxLCJ0IjoiMjAyNi0yIiwiYyI6W3siayI6IkFBIDEwMSJ9XSwiZyI6dHJ1ZSwienoiOiJnZWxlY2VrIn0';

describe('link sürüm uyumu (v1)', () => {
  it('ilk sürüm linki açılır; sonradan eklenen tercihler varsayılanı alır', () => {
    expect(decodeState(FIRST, known)).toEqual({
      state: {
        termId: '2026-2',
        cart: [
          { courseCode: 'AA 101', required: true, allowCrossLab: false },
          { courseCode: 'BB 102', required: false, allowCrossLab: true, pinnedSectionIds: ['BB 102.01'] },
        ],
        prefs: { ...DEFAULT_PREFS, freeDays: [4], earliestHour: 10, minimizeGaps: true },
      },
      unknownCourses: [],
    });
  });

  it('sonraki alanlarla üretilmiş link açılır', () => {
    expect(decodeState(SECOND, known)?.state).toEqual({
      termId: '2026-2',
      cart: [
        { courseCode: 'AA 101', required: true, allowCrossLab: false, excludedSectionIds: ['AA 101.02'] },
      ],
      prefs: {
        ...DEFAULT_PREFS,
        minimizeGaps: false,
        maxConflictHours: 1,
        blocked: [{ day: 1, from: 13, to: 14 }],
        lunchBreak: true,
        fewerDays: true,
      },
    });
  });

  it('tanınmayan yeni alan linki bozmaz', () => {
    expect(decodeState(FUTURE, known)?.state.cart).toEqual([
      { courseCode: 'AA 101', required: true, allowCrossLab: false },
    ]);
  });
});
