import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCurriculum } from './parseCurriculum.ts';
import { buildStatus, gradeState, prereqWarning } from './status.ts';

const status = buildStatus(
  parseCurriculum(readFileSync(resolve(process.cwd(), 'src/student/fixtures/mufredat-ornek.txt'), 'utf8')),
);

describe('gradeState', () => {
  it.each(['A', 'A-', 'B+', 'B', 'B-', 'C+', 'C'])('%s → geçti, tekrar alınamaz', (g) =>
    expect(gradeState(g)).toBe('passed-locked'),
  );
  it.each(['C-', 'D+', 'D'])('%s → tekrar alınabilir', (g) =>
    expect(gradeState(g)).toBe('passed-retakeable'),
  );
  it.each(['F', 'FF', 'FX', 'NA'])('%s → kaldı', (g) => expect(gradeState(g)).toBe('failed'));
  it('IP → devam ediyor', () => expect(gradeState('IP')).toBe('in-progress'));
  it.each([null, '', 'W'])('%s → alınmadı', (g) => expect(gradeState(g)).toBe('not-taken'));
});

describe('buildStatus', () => {
  it('ders durumlarını çıkarır (seçmeli boşluğuna alınan ders dahil)', () => {
    expect(status.states.get('MATH 101')).toBe('passed-locked');
    expect(status.states.get('PHYS 101')).toBe('passed-retakeable');
    expect(status.states.get('MATH 102')).toBe('failed');
    expect(status.states.get('CMPE 411')).toBe('in-progress');
    expect(status.states.get('CMPE 302')).toBe('not-taken');
  });

  it('SIS "Uygun değil" işaretli dersleri toplar', () => {
    expect([...status.ineligible].sort()).toEqual(['CMPE 101', 'CMPE 302']);
  });

  it('son notlu (ya da IP) dönem: 2. yıl güz', () => {
    expect(status.lastOrdinal).toBe(4);
    expect(status.currentYear).toBe(2);
  });

  it('tekrar alınan derste son kayıt kazanır', () => {
    const rows = parseCurriculum(
      '1. YIL / GÜZ\nXY 101\t5\t2024/Güz\tXY 101\tF\t\t\n2. YIL / GÜZ\nXY 101\t5\t2025/Bahar\tXY 101\tC\t\t\n',
    );
    expect(buildStatus(rows).states.get('XY 101')).toBe('passed-locked');
  });
});

describe('prereqWarning', () => {
  it('D ile geçilmiş ön koşul yeterli', () => {
    expect(prereqWarning('PHYS 101', status)).toBeNull();
  });
  it('hiç alınmamış ön koşulu uyarır', () => {
    expect(prereqWarning('CMPE 999', status)).toBe('Ön koşul CMPE 999 ders durumunda görünmüyor');
  });
  it('kalınan ön koşulu uyarır', () => {
    expect(prereqWarning('MATH 102', status)).toBe('Ön koşul MATH 102 ders durumunda görünmüyor');
  });
  it('"veya" ile birinden biri yeterli', () => {
    expect(prereqWarning('CMPE 999 veya MATH 101', status)).toBeNull();
  });
  it('gruplu ifadede yalnızca eksik parçayı söyler', () => {
    expect(prereqWarning('( CMPE 999 veya MATH 101 ) ve CMPE 998', status)).toBe(
      'Ön koşul CMPE 998 ders durumunda görünmüyor',
    );
  });
  it('ön koşulu olmayan ders', () => {
    expect(prereqWarning(undefined, status)).toBeNull();
  });
});

describe('prereqWarningFor — hazır ifadeyle', () => {
  it('veride hazır ifade varsa onu kullanır', async () => {
    const { prereqWarningFor } = await import('./status.ts');
    const expr = {
      type: 'and' as const,
      items: [
        { type: 'course' as const, code: 'PHYS 101' },
        { type: 'course' as const, code: 'CMPE 998' },
      ],
    };
    expect(prereqWarningFor({ prereq: expr }, status)).toBe('Ön koşul CMPE 998 ders durumunda görünmüyor');
    expect(prereqWarningFor({ prereqText: 'PHYS 101' }, status)).toBeNull();
  });
});

describe('prereqIpNoteFor (G-066)', () => {
  const mk = (states: Record<string, string>) =>
    ({ ...status, states: new Map(Object.entries(states)) }) as unknown as typeof status;

  it('ön koşul yalnız IP dersle sağlanıyorsa not verir', async () => {
    const { prereqIpNoteFor } = await import('./status.ts');
    expect(prereqIpNoteFor({ prereqText: 'CMPE 101' }, mk({ 'CMPE 101': 'in-progress' }))).toMatch(
      /CMPE 101 ile sağlanıyor; o dersten kalırsan geçersiz/,
    );
  });

  it('geçilmiş dersle sağlanıyorsa ya da eksikse not yok', async () => {
    const { prereqIpNoteFor } = await import('./status.ts');
    const s = mk({ 'CMPE 101': 'passed-locked', 'MATH 101': 'in-progress' });
    expect(prereqIpNoteFor({ prereqText: 'CMPE 101 veya MATH 101' }, s)).toBeNull();
    expect(prereqIpNoteFor({ prereqText: 'CMPE 999' }, s)).toBeNull();
    expect(prereqIpNoteFor({}, s)).toBeNull();
  });
});
