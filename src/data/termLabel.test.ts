import { semesterLabel, termLabelFromId } from './termLabel.ts';

describe('dönem adları (G-145)', () => {
  it('kimlikten ad', () => {
    expect(termLabelFromId('2026-1')).toBe('2026-2027 Güz');
    expect(termLabelFromId('2026-2')).toBe('2026-2027 Bahar');
    expect(termLabelFromId('2027-3')).toBe('2027-2028 Yaz');
    expect(termLabelFromId('demo')).toBeNull();
  });
  it('müfredat dönemi', () => {
    expect(semesterLabel(2, 'BAHAR')).toBe('2. yıl Bahar');
    expect(semesterLabel(1, 'GÜZ')).toBe('1. yıl Güz');
  });
});
