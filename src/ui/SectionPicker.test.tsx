import { render, screen } from '@testing-library/react';
import { FALL_2026 } from '../test-data/courses.ts';
import { buildOptions } from '../solver/options.ts';
import { SectionPicker } from './SectionPicker.tsx';

const find = (code: string) => FALL_2026.find((c) => c.code === code)!;

describe('SectionPicker', () => {
  it('seçmeden önce çakışma uyarısı gösterir', () => {
    const chosen = buildOptions(find('EEEN 103'));
    render(<SectionPicker course={find('CMPE 321')} chosen={chosen} onPin={() => {}} onExclude={() => {}} />);
    expect(screen.getByText("⚠ EEEN 103 ile Salı 16:00'da çakışır")).toBeInTheDocument();
  });

  it('birden çok saati virgülle listeler', () => {
    const chosen = buildOptions(find('EEEN 103'));
    render(<SectionPicker course={find('CMPE 331')} chosen={chosen} onPin={() => {}} onExclude={() => {}} />);
    expect(screen.getByText("⚠ EEEN 103 ile Salı 10:00, Salı 11:00'de çakışır")).toBeInTheDocument();
  });

  it('şubenin gün ve saatini okunur yazar', () => {
    render(<SectionPicker course={find('CMPE 321')} chosen={[]} onPin={() => {}} onExclude={() => {}} />);
    expect(screen.getByText('Salı 14:00–16:50')).toBeInTheDocument();
    expect(screen.getByText('Cuma 15:00–15:50')).toBeInTheDocument();
  });
});

describe('SectionPicker — tür etiketi', () => {
  it('lab, PS ve belirsiz uygulama ayrı etiketlenir', () => {
    const c = {
      ...find('CMPE 321'),
      sections: [
        { ...find('CMPE 321').sections[0]!, kind: 'teori' as const },
        { ...find('CMPE 321').sections[1]!, kind: 'ps' as const },
      ],
    };
    render(<SectionPicker course={c} chosen={[]} onPin={() => {}} onExclude={() => {}} />);
    expect(screen.getByText('PS')).toBeInTheDocument();
  });
});
