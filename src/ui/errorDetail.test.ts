// Hata ayrıntısı: yalnız sürüm ve teknik mesaj; adres, ders durumu, yığın izi girmez.
import { errorDetail } from './errorDetail.ts';

describe('errorDetail', () => {
  it('sürüm, hata türü ve mesaj; yığın izi yok', () => {
    const e = new TypeError('x is undefined');
    expect(errorDetail(e, 'abc1234')).toBe('Clashless abc1234 · TypeError: x is undefined');
  });

  it('Error olmayan değer ve çok uzun mesaj kısaltılır', () => {
    expect(errorDetail('düz metin', 'yerel')).toBe('Clashless yerel · Hata: düz metin');
    expect(errorDetail(new Error('a'.repeat(500)), 'yerel').length).toBeLessThanOrEqual(240);
  });
});
