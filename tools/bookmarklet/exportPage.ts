import { parseEctsSchedule } from '../../src/ingest/parseEctsSchedule.ts';

export type ExportResult = { ok: true; filename: string; json: string } | { ok: false; error: string };

const safe = (code: string) => code.replace(/[^A-Za-z0-9]+/g, '_');

/** Açık sayfayı tanır ve uygun ayrıştırıcıyla JSON'a çevirir. Ağ isteği yapmaz. */
export function exportPage(doc: Document, url: string): ExportResult {
  try {
    const path = new URL(url).pathname;
    if (/\/Course\/Schedule$/i.test(path)) {
      const course = parseEctsSchedule(doc, url);
      return {
        ok: true,
        filename: `${safe(course.code)}.schedule.json`,
        json: JSON.stringify(course, null, 2),
      };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  return { ok: false, error: 'Bu bir ECTS ders programı sayfası değil' };
}
