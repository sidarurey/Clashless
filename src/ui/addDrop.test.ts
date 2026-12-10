import { addDropText, termCountdown } from './registration.ts';
import { parseTerm } from '../data/schema.ts';

// G-016: ekle-bırak haftası
const ad = { start: '2027-01-25', end: '2027-01-29' };
const at = (iso: string) => new Date(`${iso}T12:00:00`);

describe('ekle-bırak (G-016)', () => {
  it('öncesi, sırası, son gün, sonrası', () => {
    expect(addDropText(ad, at('2027-01-22'))).toBe('Ekle-bırağa 3 gün kaldı (25–29 Ocak).');
    expect(addDropText(ad, at('2027-01-24'))).toBe('Ekle-bırak yarın başlıyor (25–29 Ocak).');
    expect(addDropText(ad, at('2027-01-26'))).toMatch(/^Ekle-bırak sürüyor \(29 Ocak/);
    expect(addDropText(ad, at('2027-01-29'))).toBe('Ekle-bırakta bugün son gün.');
    expect(addDropText(ad, at('2027-01-30'))).toBeNull();
  });
  it('kayıt sürerken kayıt, bittikten sonra ekle-bırak söylenir', () => {
    const term = { registration: { start: '2027-01-18', end: '2027-01-22' }, addDrop: ad };
    expect(termCountdown(term, at('2027-01-20'))).toMatch(/^Ders kaydı sürüyor/);
    expect(termCountdown(term, at('2027-01-23'))).toBe('Ekle-bırağa 2 gün kaldı (25–29 Ocak).');
    expect(termCountdown({ addDrop: ad }, at('2027-01-26'))).toMatch(/^Ekle-bırak sürüyor/);
    expect(termCountdown({}, at('2027-01-26'))).toBeNull();
  });
  it('şema addDrop alanını kabul eder', () => {
    const t = parseTerm({ id: 't', label: 'x', updatedAt: '2026-12-01', courses: [], addDrop: ad });
    expect(t.addDrop).toEqual(ad);
  });
});
