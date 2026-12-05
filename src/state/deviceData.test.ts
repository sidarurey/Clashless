// Cihazdaki kayıt günü işaretleri: dönem başına ayrı anahtar; listelenir ve silinir. Depolama kapalıysa sessiz.
import { clearRegistrationMarks, registrationMarkTerms } from './deviceData.ts';

describe('kayıt günü işaretleri (cihaz)', () => {
  beforeEach(() => localStorage.clear());

  it('işaret bulunan dönemleri listeler, diğer anahtarlara dokunmaz', () => {
    localStorage.setItem('clashless:kayit:2026-2', '{}');
    localStorage.setItem('clashless:kayit:2027-1', '{}');
    localStorage.setItem('clashless:v1', '{}');
    expect(registrationMarkTerms()).toEqual(['2026-2', '2027-1']);
    clearRegistrationMarks();
    expect(registrationMarkTerms()).toEqual([]);
    expect(localStorage.getItem('clashless:v1')).toBe('{}');
  });

  it('depolama kapalıysa boş liste verir ve silme hata atmaz', () => {
    const spy = vi.spyOn(Storage.prototype, 'key').mockImplementation(() => {
      throw new Error('kapalı');
    });
    expect(registrationMarkTerms()).toEqual([]);
    expect(() => clearRegistrationMarks()).not.toThrow();
    spy.mockRestore();
  });
});
