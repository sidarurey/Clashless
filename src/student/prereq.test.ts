import { parsePrereq, prereqCodes, unmetParts } from './prereq.ts';

const ok = (passed: string[]) => (c: string) => passed.includes(c);

describe('parsePrereq', () => {
  it('tek ders', () => {
    expect(parsePrereq('CMPE 101')).toEqual({ type: 'course', code: 'CMPE 101' });
  });

  it('gruplu ifade: ( A veya B veya C ) ve D', () => {
    const e = parsePrereq('( MATH 217 veya MATH 259 veya MATH 292 ) ve MATH 240');
    expect(prereqCodes(e)).toEqual(['MATH 217', 'MATH 259', 'MATH 292', 'MATH 240']);
    expect(unmetParts(e, ok(['MATH 259', 'MATH 240']))).toEqual([]);
    expect(unmetParts(e, ok(['MATH 240']))).toEqual(['MATH 217 veya MATH 259 veya MATH 292']);
    expect(unmetParts(e, ok(['MATH 217']))).toEqual(['MATH 240']);
  });

  it('"ve" "veya"dan önce bağlar (parantezsiz)', () => {
    const e = parsePrereq('AA 101 veya BB 101 ve CC 101');
    expect(unmetParts(e, ok(['AA 101']))).toEqual([]);
    expect(unmetParts(e, ok(['BB 101']))).toEqual(['AA 101 veya BB 101 ve CC 101']);
  });

  it('İngilizce and/or ve büyük-küçük harf', () => {
    const e = parsePrereq('(MATH 101 OR MATH 103) AND PHYS 101');
    expect(unmetParts(e, ok(['MATH 103', 'PHYS 101']))).toEqual([]);
  });

  it('boş ya da kodsuz metin → null', () => {
    expect(parsePrereq('')).toBeNull();
    expect(parsePrereq('Bölüm başkanı onayı')).toBeNull();
    expect(parsePrereq(undefined)).toBeNull();
  });

  it('bozuk parantezde çökmez, kodları yine bulur', () => {
    const e = parsePrereq('( MATH 217 veya MATH 259 ve MATH 240');
    expect(prereqCodes(e)).toEqual(['MATH 217', 'MATH 259', 'MATH 240']);
  });
});

describe('faz 3 I1 — düz metinden sahte ders kodu çıkmaz', () => {
  it('"en az 120 AKTS" ders kodu değildir', () => {
    expect(prereqCodes(parsePrereq('en az 120 AKTS'))).toEqual([]);
    expect(prereqCodes(parsePrereq('at least 120 ECTS'))).toEqual([]);
  });

  it('"veya hoca izni" gibi ders dışı seçenek korunur ve uyarıda görünür', () => {
    const e = parsePrereq('MATH 101 or consent of instructor');
    expect(prereqCodes(e)).toEqual(['MATH 101']);
    expect(unmetParts(e, () => false)).toEqual(['MATH 101 veya consent of instructor']);
    expect(unmetParts(e, (c) => c === 'MATH 101')).toEqual([]);
  });

  it('küçük harfli kelimeler ders kodu sayılmaz, gerçek kodlar bulunur', () => {
    expect(prereqCodes(parsePrereq('CMPE 101 ve en az 60 AKTS'))).toEqual(['CMPE 101']);
  });
});
