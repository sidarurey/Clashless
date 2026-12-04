const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
const COURSE_CODE = /^[A-ZÇĞİÖŞÜ]{2,5}(?:\/[A-Z])? \d{3}[A-Z]?$/;

export interface ElectiveListPage {
  name: string;
  academicYear: number;
  page: number;
  pageCount: number;
  total: number | null;
  codes: string[];
}

/** ECTS "Seçmeli Listesi Dersleri" sayfasının bir sayfasını okur. */
export function parseEctsElectiveList(doc: Document): ElectiveListPage {
  const title = Array.from(doc.querySelectorAll('h4'))
    .map((h) => clean(h.textContent))
    .map((t) => /^(\d{4})-\d{4}\s*\|\s*(.+)$/.exec(t))
    .find(Boolean);
  if (!title) throw new Error('Bu sayfa bir ECTS seçmeli liste sayfası değil (liste başlığı bulunamadı).');
  const pages = Array.from(doc.querySelectorAll('ul.pagination li'))
    .map((li) => ({ n: Number(li.getAttribute('title')), active: li.classList.contains('active') }))
    .filter((p) => Number.isInteger(p.n) && p.n > 0);
  const total = /(\d+)\s*Sonuç bulundu/.exec(clean(doc.body.textContent))?.[1];
  const codes = Array.from(doc.querySelectorAll('h1.panel-title a:first-child'))
    .map((a) => clean(a.textContent))
    .filter((c) => COURSE_CODE.test(c));
  return {
    name: title[2]!,
    academicYear: Number(title[1]),
    page: pages.find((p) => p.active)?.n ?? 1,
    pageCount: Math.max(1, ...pages.map((p) => p.n)),
    total: total ? Number(total) : null,
    codes: [...new Set(codes)],
  };
}
