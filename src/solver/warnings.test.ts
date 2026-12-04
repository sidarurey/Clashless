import { FALL_2026 } from '../test-data/courses.ts';
import { buildOptions } from './options.ts';
import { warningsForSection } from './warnings.ts';

const find = (code: string) => FALL_2026.find((c) => c.code === code)!;

describe('warningsForSection', () => {
  const eeen = buildOptions(find('EEEN 103'))[0]!;
  const cmpe321 = find('CMPE 321').sections.find((s) => s.code === '01')!;

  it('seçilmiş derslerle çakışan saatleri listeler', () => {
    expect(warningsForSection(cmpe321, 'CMPE 321', [eeen])).toEqual([
      { courseCode: 'EEEN 103', sectionId: 'EEEN 103.01/0101', slots: [{ day: 1, hour: 16 }] },
    ]);
  });

  it('çakışmanın teori kısmından geldiğini doğru şubeyle söyler', () => {
    const cmpe331 = find('CMPE 331').sections.find((s) => s.code === '01')!;
    expect(warningsForSection(cmpe331, 'CMPE 331', [eeen])).toEqual([
      {
        courseCode: 'EEEN 103',
        sectionId: 'EEEN 103.01',
        slots: [
          { day: 1, hour: 10 },
          { day: 1, hour: 11 },
        ],
      },
    ]);
  });

  it('aynı dersin kendi seçeneğiyle karşılaştırmaz', () => {
    const own = buildOptions(find('CMPE 321'))[0]!;
    expect(warningsForSection(cmpe321, 'CMPE 321', [own])).toEqual([]);
  });

  it('çakışma yoksa boş döner', () => {
    const bus = buildOptions(find('BUS 211'))[0]!;
    expect(warningsForSection(cmpe321, 'CMPE 321', [bus])).toEqual([]);
  });
});
