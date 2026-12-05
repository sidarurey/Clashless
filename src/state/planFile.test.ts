// Plan dosyası: planlar JSON olarak dışa/içe aktarılır; öğrenci notu ve ders durumu dosyaya girmez.
import { DEFAULT_PREFS } from '../solver/solve.ts';
import { plansFromFile, plansToFile } from './planFile.ts';
import type { SavedPlan } from './store.ts';

const plan: SavedPlan = {
  name: 'A planı',
  termId: '2026-2',
  cart: [{ courseCode: 'AA 101', required: true, allowCrossLab: false, pinnedSectionIds: ['AA 101.01'] }],
  prefs: { ...DEFAULT_PREFS, freeDays: [4] },
  savedAt: '2026-12-05T10:00:00.000Z',
};

describe('plan dosyası', () => {
  it('dışa aktarılan dosya geri okunur ve aynı planları verir', () => {
    expect(plansFromFile(plansToFile([plan]))).toEqual([plan]);
  });

  it('dosyada yalnız planlar var: ders durumu ya da not alanı yok', () => {
    const json = JSON.parse(plansToFile([plan])) as Record<string, unknown>;
    expect(Object.keys(json).sort()).toEqual(['app', 'plans', 'v']);
    expect(plansToFile([plan])).not.toMatch(/curriculum|grade|not/i);
  });

  it('Clashless dosyası olmayan, bozuk ya da plansız dosyayı reddeder', () => {
    expect(plansFromFile('bozuk')).toBeNull();
    expect(plansFromFile(JSON.stringify({ plans: [plan] }))).toBeNull();
    expect(plansFromFile(JSON.stringify({ app: 'clashless', v: 1, plans: [] }))).toBeNull();
  });

  it('bozuk planı atar, sağlamı alır', () => {
    const text = JSON.stringify({ app: 'clashless', v: 1, plans: [{ name: 5 }, plan] });
    expect(plansFromFile(text)).toEqual([plan]);
  });
});
