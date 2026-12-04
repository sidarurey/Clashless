import type { AssessmentItem, CourseDetail } from '../data/schema.ts';
import { parsePrereq, prereqCodes } from '../student/prereq.ts';

const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();

function rowValue(doc: Document, label: string): Element | null {
  for (const l of Array.from(doc.querySelectorAll('td > label'))) {
    if (clean(l.textContent) === label) return l.parentElement?.nextElementSibling ?? null;
  }
  return null;
}

function infoTable(doc: Document): Record<string, string> {
  for (const t of Array.from(doc.querySelectorAll('table'))) {
    const heads = Array.from(t.querySelectorAll('thead th')).map((th) => clean(th.textContent));
    if (!heads.includes('Ders Kodu') || !heads.includes('AKTS')) continue;
    const cells = Array.from(t.querySelectorAll('tbody tr:first-child td')).map((td) =>
      clean(td.textContent),
    );
    return Object.fromEntries(heads.map((h, i) => [h, cells[i] ?? '']));
  }
  return {};
}

function assessment(doc: Document): AssessmentItem[] {
  const table = Array.from(doc.querySelectorAll('table')).find((t) =>
    clean(t.querySelector('th')?.textContent).startsWith('Değerlendirme Yöntemi'),
  );
  if (!table) return [];
  const out: AssessmentItem[] = [];
  for (const tr of Array.from(table.querySelectorAll('tr'))) {
    const tds = Array.from(tr.querySelectorAll('td')).map((td) => clean(td.textContent));
    if (tds.length < 3 || tds[0]!.startsWith('Toplam')) continue;
    const count = Number(tds[1]);
    const percent = Number(tds[2]);
    if (!Number.isFinite(percent)) continue;
    out.push({ type: tds[0]!, count: Number.isFinite(count) ? count : 0, percent });
  }
  return out;
}

function weeklyTopics(doc: Document): { week: number; topic: string }[] {
  const out: { week: number; topic: string }[] = [];
  for (const l of Array.from(doc.querySelectorAll('td > label'))) {
    const m = /^(\d+)\s*\.\s*Hafta$/.exec(clean(l.textContent));
    if (!m) continue;
    out.push({ week: Number(m[1]), topic: clean(l.parentElement?.nextElementSibling?.textContent) });
  }
  return out;
}

export function parseEctsDetail(doc: Document): { code: string; detail: CourseDetail } {
  const title = Array.from(doc.querySelectorAll('h4'))
    .map((h) => clean(h.textContent))
    .find((t) => /^[A-ZÇĞİÖŞÜ]{2,5}(?:\/[A-Z])? \d{3}[A-Z]? : /.test(t));
  const info = infoTable(doc);
  const code = info['Ders Kodu'] || title?.split(' : ')[0];
  if (!code) throw new Error('Bu sayfa bir ECTS ders detay sayfası değil (ders kodu bulunamadı).');

  const [theory, practice] = (info['Teori+Uygulama (Saat)'] ?? '').split('+').map(Number);
  const workload = /:\s*(\d+)\s*saat(?:\s*\+\s*(\d+)\s*dakika)?/.exec(
    clean(
      Array.from(doc.querySelectorAll('.form-group')).find((d) => /Ders Yükü/.test(d.textContent ?? ''))
        ?.textContent,
    ),
  );
  const prereqCell = rowValue(doc, 'Dersin Ön Koşulları');
  const prereqText = Array.from(prereqCell?.querySelectorAll('div') ?? [])
    .map((d) => clean(d.textContent))
    .map((t) => /^(?:Özel Koşul|Ön Koşullar?)\s*:\s*(.+)$/.exec(t)?.[1])
    .filter(Boolean)
    .map((t, _i, all) => (all.length > 1 ? `( ${t} )` : t!)) // birden çok satır: önceliği koru
    .join(' ve ');

  return {
    code,
    detail: {
      ects: Number(info['AKTS']) || 0,
      year: Number(/(\d)/.exec(info['Ders Yılı'] ?? '')?.[1] ?? 0),
      theoryHours: Number.isFinite(theory) ? theory! : 0,
      practiceHours: Number.isFinite(practice) ? practice! : 0,
      workloadHours: workload ? Number(workload[1]) + Number(workload[2] ?? 0) / 60 : 0,
      assessment: assessment(doc),
      prereqCodes: prereqCodes(parsePrereq(prereqText)),
      prereqText: prereqText || undefined,
      weeklyTopics: weeklyTopics(doc),
      policyText: clean(rowValue(doc, 'Gereksinimler ve Politikalar')?.textContent) || undefined,
    },
  };
}
