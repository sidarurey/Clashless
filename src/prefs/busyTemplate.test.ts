import { BUSY_TEMPLATE_KEY, readBusyTemplate, saveBusyTemplate } from './busyTemplate.ts';

describe('meşgul saat şablonu (K-042)', () => {
  afterEach(() => localStorage.removeItem(BUSY_TEMPLATE_KEY));
  it('kaydeder ve geri okur', () => {
    saveBusyTemplate([{ day: 1, from: 13, to: 15, label: 'İş' }]);
    expect(readBusyTemplate()).toEqual([{ day: 1, from: 13, to: 15, label: 'İş' }]);
  });
  it('bozuk kayıtta boş ya da yalnız geçerliler', () => {
    localStorage.setItem(BUSY_TEMPLATE_KEY, '{bozuk');
    expect(readBusyTemplate()).toEqual([]);
    localStorage.setItem(
      BUSY_TEMPLATE_KEY,
      JSON.stringify([
        { day: 9, from: 1, to: 2 },
        { day: 0, from: 9, to: 9 },
      ]),
    );
    expect(readBusyTemplate()).toEqual([{ day: 0, from: 9, to: 9 }]);
  });
});
