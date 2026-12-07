import { parseEctsDetail } from '../../src/ingest/parseEctsDetail.ts';
import { parseEctsElectiveList } from '../../src/ingest/parseEctsElectiveList.ts';
import { parseEctsSchedulePage } from '../../src/ingest/parseEctsSchedule.ts';

/** G-127: dışa aktarma biçimi sürümü; merge eski sürümle aktarılmış dosyaları uyarır. */
export const EXPORT_VERSION = 2;

export type ExportResult =
  { ok: true; filename: string; json: string; warnings: string[] } | { ok: false; error: string };

const TR: Record<string, string> = {
  ç: 'c',
  Ç: 'C',
  ğ: 'g',
  Ğ: 'G',
  ı: 'i',
  İ: 'I',
  ö: 'o',
  Ö: 'O',
  ş: 's',
  Ş: 'S',
  ü: 'u',
  Ü: 'U',
};
const safe = (code: string) =>
  code.replace(/[çÇğĞıİöÖşŞüÜ]/g, (ch) => TR[ch]!).replace(/[^A-Za-z0-9]+/g, '_');

/** Açık sayfayı tanır ve uygun ayrıştırıcıyla JSON'a çevirir. Ağ isteği yapmaz. */
export function exportPage(doc: Document, url: string): ExportResult {
  try {
    const path = new URL(url).pathname;
    if (/\/Course\/Schedule$/i.test(path)) {
      const page = parseEctsSchedulePage(doc, url);
      if (!page.allSections)
        return {
          ok: false,
          error: "Önce 'All Sections' görünümünü seç; şu an yalnızca bir section görünüyor.",
        };
      if (page.panelCount > 0 && page.course.sections.length === 0)
        return { ok: false, error: `Sayfada ders var ama hiçbiri okunamadı:\n${page.warnings.join('\n')}` };
      if (!page.termId)
        return {
          ok: false,
          error: 'Seçili dönem okunamadı; dönem düğmesini (örn. 2026/2) seçip tekrar dene.',
        };
      return {
        ok: true,
        filename: `${safe(page.course.code)}.schedule.json`,
        json: JSON.stringify({ exportVersion: EXPORT_VERSION, termId: page.termId, ...page.course }, null, 2),
        warnings: page.warnings,
      };
    }
    if (/\/Course\/Detail$/i.test(path)) {
      const { code, detail } = parseEctsDetail(doc);
      const yearText = Array.from(doc.querySelectorAll('h4, td'))
        .map((e) => e.textContent ?? '')
        .find((t) => /\d{4}-\d{4}/.test(t));
      const academicYear = Number(/(\d{4})-\d{4}/.exec(yearText ?? '')?.[1]);
      if (!academicYear) return { ok: false, error: 'Akademik yıl okunamadı; yıl seçiciden doğru yılı seç.' };
      return {
        ok: true,
        filename: `${safe(code)}.detail.json`,
        json: JSON.stringify({ exportVersion: EXPORT_VERSION, code, academicYear, detail }, null, 2),
        warnings: [],
      };
    }
    if (/\/Elective\/Detail$/i.test(path)) {
      const list = parseEctsElectiveList(doc);
      if (list.filtered)
        return {
          ok: false,
          error:
            'Önce liste filtrelerini (dönem, ders kodu, dil) temizle; şu an listenin bir kısmı görünüyor.',
        };
      return {
        ok: true,
        filename: `${safe(list.name)}.p${list.page}.elective.json`,
        json: JSON.stringify({ exportVersion: EXPORT_VERSION, ...list }, null, 2),
        warnings:
          list.pageCount > 1
            ? [`Bu liste ${list.pageCount} sayfa; diğer sayfaları da açıp yer imine tıkla.`]
            : [],
      };
    }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
  return { ok: false, error: 'Bu bir ECTS ders programı, ders detay ya da seçmeli liste sayfası değil' };
}
