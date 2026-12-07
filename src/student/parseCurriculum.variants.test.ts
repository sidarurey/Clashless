import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCurriculum } from './parseCurriculum.ts';

// G-185: yapıştırma biçim farkları aynı sonucu vermeli.
const sample = readFileSync(resolve(process.cwd(), 'src/student/fixtures/mufredat-ornek.txt'), 'utf8');
const base = parseCurriculum(sample);

describe('parseCurriculum — biçim varyasyonları', () => {
  it('örnek boş değil', () => expect(base.length).toBeGreaterThan(5));
  it('CRLF satır sonu', () => expect(parseCurriculum(sample.replace(/\n/g, '\r\n'))).toEqual(base));
  it('araya boş satırlar', () => expect(parseCurriculum(sample.replace(/\n/g, '\n\n'))).toEqual(base));
  it('satır sonunda fazla sekme', () =>
    expect(parseCurriculum(sample.replace(/\n/g, '\t\t\n'))).toEqual(base));
  it('başta ve sonda boşluk', () => expect(parseCurriculum(`\n\n  ${sample}  \n`)).toEqual(base));
});
