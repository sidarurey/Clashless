export interface CurriculumRow {
  year: number;
  semester: 'GÜZ' | 'BAHAR';
  /** "CMPE 351" ya da seçmeli liste adı ("CMPE Fakülte Listesi") */
  item: string;
  isElectiveSlot: boolean;
  credits: number;
  /** "2024/Güz" */
  lastTerm: string | null;
  takenCode: string | null;
  grade: string | null;
  /** "Uygun değil", "[2025/1 EEEN 103(F)]", "Packet[…]" */
  note: string;
}

export const COURSE_CODE_RE = /^[A-ZÇĞİÖŞÜ]{2,5}(?:\/[A-Z])? \d{3}[A-Z]?$/;
const HEADING = /^\s*(\d)\.\s*(YIL|YEAR)\s*\/\s*(GÜZ|BAHAR|FALL|SPRING)\b/i;

const cell = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** SIS "Mevcut Müfredat" sayfasından kopyalanan metni satırlara ayırır. Tanınmayan satırları atlar. */
export function parseCurriculum(text: string): CurriculumRow[] {
  const rows: CurriculumRow[] = [];
  let year = 0;
  let semester: CurriculumRow['semester'] = 'GÜZ';
  for (const line of text.split(/\r?\n/)) {
    const h = HEADING.exec(line);
    if (h) {
      year = Number(h[1]);
      semester = /GÜZ|FALL/i.test(h[3]!) ? 'GÜZ' : 'BAHAR';
      continue;
    }
    if (!year || !line.includes('\t')) continue;
    const cells = line.split('\t');
    const item = cell(cells[0]);
    const credits = Number(cell(cells[1]).replace(',', '.'));
    if (!item || !Number.isFinite(credits) || cell(cells[1]) === '') continue; // başlık satırı vb.
    rows.push({
      year,
      semester,
      item,
      isElectiveSlot: !COURSE_CODE_RE.test(item),
      credits,
      lastTerm: cell(cells[2]) || null,
      takenCode: cell(cells[3]) || null,
      grade: cell(cells[4]) || null,
      note: cell(cells[5]),
    });
  }
  return rows;
}
