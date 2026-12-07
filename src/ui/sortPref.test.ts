import { loadSortKey, saveSortKey, SORT_STORAGE } from './sortPref.ts';

describe('sıralama tercihi (G-051)', () => {
  afterEach(() => localStorage.removeItem(SORT_STORAGE));
  it('kaydedilen sıralamayı geri okur', () => {
    saveSortKey('bosluk');
    expect(loadSortKey()).toBe('bosluk');
  });
  it('kayıt yoksa ya da geçersizse varsayılan', () => {
    expect(loadSortKey()).toBe('puan');
    localStorage.setItem(SORT_STORAGE, 'toString');
    expect(loadSortKey()).toBe('puan');
  });
});
