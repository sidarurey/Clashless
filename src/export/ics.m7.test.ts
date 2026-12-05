// Faz 3 M7: tatiller, çakışmayan UID, takvim adı.
import { buildOptions } from '../solver/options.ts';
import { course, sec } from '../test-data/courses.ts';
import { scheduleToIcs } from './ics.ts';

const unfold = (s: string) => s.replace(/\r\n /g, '');
const A = course('TÜRK 101', [sec('TÜRK 101', '01', [[2, [10, 11]]])]); // Çarşamba
const B = course('TRK 101', [sec('TRK 101', '01', [[2, [14]]])]);
const dates = { start: '2027-01-25', end: '2027-05-07' };

describe('ICS M7', () => {
  it('dönem içindeki tatil, dersin gününe denk geliyorsa EXDATE olarak atlanır', () => {
    const ics = unfold(
      scheduleToIcs(
        buildOptions(A),
        [A],
        { ...dates, holidays: ['2027-03-10', '2027-03-11', '2027-06-02'] },
        'X',
      ),
    );
    // 10 Mart 2027 Çarşamba, ders 10:00 İstanbul = 07:00Z; Perşembe ve dönem dışı tatiller yazılmaz.
    expect(ics).toContain('EXDATE:20270310T070000Z');
    expect(ics).not.toContain('20270311');
    expect(ics).not.toContain('20270602');
  });

  it("Türkçe harf farkı olan section kimlikleri aynı UID'yi almaz", () => {
    const ics = scheduleToIcs([...buildOptions(A), ...buildOptions(B)], [A, B], dates, 'X');
    const uids = unfold(ics)
      .split('\r\n')
      .filter((l) => l.startsWith('UID:'));
    expect(new Set(uids).size).toBe(uids.length);
  });

  it('takvim adı yazılır', () => {
    const ics = unfold(
      scheduleToIcs(buildOptions(A), [A], { ...dates, calName: 'Clashless · 2026-2027 Bahar' }, 'X'),
    );
    expect(ics).toContain('X-WR-CALNAME:Clashless · 2026-2027 Bahar');
  });
});
