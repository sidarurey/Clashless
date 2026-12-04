import type { Course, Day, Section, Session } from '../data/schema.ts';

const PANEL_CODE = /^([A-ZÇĞİÖŞÜ]{2,5}(?:\/[A-Z])?\s\d{3}[A-Z]?)\.(\d{2}(?:\/\d{4})?)$/;

interface RawSlot {
  courseCode: string;
  sectionCode: string;
  day: Day | null; // null = Online satırı
  hour: number | null;
  room: string;
  instructors: string[];
}

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

/** "Kısıt :" / "Özel Koşul :" gibi bir etiketin yanındaki <label> metnini bulur. */
function labelAfter(doc: Document, caption: string): string | undefined {
  for (const label of Array.from(doc.querySelectorAll('label'))) {
    const parentText = clean(label.parentElement?.firstChild?.textContent);
    if (parentText.startsWith(caption)) {
      const v = clean(label.textContent);
      return v || undefined;
    }
  }
  return undefined;
}

function readPanel(panel: Element): Omit<RawSlot, 'day' | 'hour'> | null {
  const codeText = clean(panel.querySelector('b')?.textContent);
  const m = PANEL_CODE.exec(codeText);
  if (!m) return null;
  // Derslik: <b> sonrası, ilk <span>'den önceki metin düğümleri
  let room = '';
  for (let n = panel.querySelector('b')?.nextSibling ?? null; n; n = n.nextSibling) {
    if (n.nodeType === 1 && (n as Element).tagName === 'SPAN') break;
    if (n.nodeType === 3) room += n.textContent ?? '';
  }
  const instructors = Array.from(panel.querySelectorAll('span'))
    .map((s) => clean(s.textContent))
    .filter(Boolean);
  return { courseCode: m[1]!, sectionCode: m[2]!, room: clean(room), instructors };
}

/** Başlık satırındaki gün sütunlarının colspan'lerinden, gövde sütun indeksini gün indeksine çeviren tablo. */
function dayColumns(table: HTMLTableElement): number[] {
  const header = table.querySelector('tr');
  const map: number[] = [];
  Array.from(header?.children ?? [])
    .slice(1)
    .forEach((th, day) => {
      const span = Number(th.getAttribute('colspan') ?? '1') || 1;
      for (let i = 0; i < span; i++) map.push(day);
    });
  return map;
}

function collectSlots(table: HTMLTableElement, warnings: string[]): RawSlot[] {
  const slots: RawSlot[] = [];
  const colToDay = dayColumns(table);
  const rows = Array.from(table.querySelectorAll('tr')).slice(1);
  for (const row of rows) {
    const cells = Array.from(row.children);
    const label = clean(cells[0]?.textContent);
    const online = label === 'Online';
    const hm = /^(\d{1,2}):00$/.exec(label);
    if (!online && !hm) continue;
    const hour = hm ? Number(hm[1]) : null;
    let col = 0;
    for (const cell of cells.slice(1)) {
      const span = Number(cell.getAttribute('colspan') ?? '1') || 1;
      for (const panel of Array.from(cell.querySelectorAll('div.panel'))) {
        const data = readPanel(panel);
        if (!data) {
          warnings.push(`Ayrıştırılamayan panel atlandı: "${clean(panel.textContent)}"`);
          continue;
        }
        const day = colToDay[col];
        if (!online && (day === undefined || day > 6)) {
          warnings.push(`${data.courseCode}.${data.sectionCode}: gün sütunu belirlenemedi (sütun ${col}).`);
          continue;
        }
        slots.push({ ...data, day: online ? null : (day as Day), hour });
      }
      col += span;
    }
  }
  return slots;
}

export interface SchedulePage {
  course: Course;
  /** "2026-1" (akademik yılın ilk yılı + dönem numarası) ya da okunamazsa null */
  termId: string | null;
  /** "All Sections" görünümünde mi (şube filtresi kapalı) */
  allSections: boolean;
  /** Ders paneli sayısı (ayrıştırılamayanlar dahil) */
  panelCount: number;
  warnings: string[];
}

function readTermId(doc: Document): string | null {
  const selected = doc.querySelector('a.btn-danger[id^="Term_"]');
  const m = /^(\d{4})\/(\d)$/.exec(clean(selected?.textContent));
  if (m) return `${m[1]}-${m[2]}`;
  return null;
}

export function parseEctsSchedule(doc: Document, url: string): Course {
  const page = parseEctsSchedulePage(doc, url);
  page.warnings.forEach((w) => console.warn(`[parseEctsSchedule] ${w}`));
  return page.course;
}

export function parseEctsSchedulePage(doc: Document, url: string): SchedulePage {
  const warnings: string[] = [];
  const links = doc.querySelectorAll('h1.panel-title a');
  const code = clean(links[0]?.textContent);
  const name = clean(links[1]?.textContent);
  if (!code) throw new Error('Bu sayfa bir ECTS ders programı sayfası değil (ders kodu bulunamadı).');
  const table = doc.querySelector<HTMLTableElement>('table.table-bordered');
  if (!table) throw new Error(`${code}: ders programı tablosu bulunamadı.`);

  const bySection = new Map<string, { slots: RawSlot[]; online: boolean }>();
  for (const s of collectSlots(table, warnings)) {
    if (s.courseCode !== code) {
      warnings.push(`Başka derse ait panel atlandı: ${s.courseCode}.${s.sectionCode}`);
      continue;
    }
    const entry = bySection.get(s.sectionCode) ?? { slots: [], online: false };
    if (s.day === null) entry.online = true;
    else entry.slots.push(s);
    bySection.set(s.sectionCode, entry);
  }

  const sections: Section[] = [];
  for (const [sectionCode, { slots, online }] of bySection) {
    const grouped = new Map<string, Session>();
    for (const s of slots) {
      const key = `${s.day}|${s.room}|${s.instructors.join(',')}`;
      const session = grouped.get(key) ?? {
        day: s.day as Day,
        hours: [],
        room: s.room,
        instructors: s.instructors,
      };
      if (!session.hours.includes(s.hour!)) session.hours.push(s.hour!);
      grouped.set(key, session);
    }
    const sessions = [...grouped.values()]
      .map((x) => ({ ...x, hours: [...x.hours].sort((a, b) => a - b) }))
      .sort((a, b) => a.day - b.day || a.hours[0]! - b.hours[0]!);
    const slash = sectionCode.indexOf('/');
    sections.push({
      id: `${code}.${sectionCode}`,
      code: sectionCode,
      parent: slash === -1 ? null : sectionCode.slice(0, slash),
      kind: slash === -1 ? 'teori' : 'uygulama',
      sessions,
      online: online && sessions.length === 0,
    });
  }
  sections.sort((a, b) => a.code.localeCompare(b.code));

  const ects = Number(labelAfter(doc, 'AKTS Kredisi'));
  const course: Course = {
    code,
    name,
    sourceUrl: url,
    prereqText:
      labelAfter(doc, 'Özel Koşul') ?? labelAfter(doc, 'Ön Koşullar') ?? labelAfter(doc, 'Ön Koşul'),
    restrictionText: labelAfter(doc, 'Kısıt'),
    sections,
  };
  if (Number.isFinite(ects) && ects > 0) course.ects = ects;
  const filter = doc.querySelector<HTMLInputElement>('#selectedcoursecode-control')?.value;
  return {
    course,
    termId: readTermId(doc),
    allSections: filter === 'CourseCode_', // kontrol yoksa (işaretleme değişti) güvenli tarafta kal
    panelCount: table.querySelectorAll('div.panel').length,
    warnings,
  };
}
