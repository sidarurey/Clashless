// G-145: dönem adları tek yerde.

/** "2026-1" → "2026-2027 Güz", "2026-2" → "2026-2027 Bahar", "2026-3" → "2026-2027 Yaz"; tanınmazsa null. */
export function termLabelFromId(id: string): string | null {
  const m = /^(\d{4})-([123])$/.exec(id);
  if (!m) return null;
  const y = Number(m[1]);
  return `${y}-${y + 1} ${['Güz', 'Bahar', 'Yaz'][Number(m[2]) - 1]}`;
}

/** Müfredat dönemi: 2, "BAHAR" → "2. yıl Bahar" */
export const semesterLabel = (year: number, semester: 'GÜZ' | 'BAHAR') =>
  `${year}. yıl ${semester === 'GÜZ' ? 'Güz' : 'Bahar'}`;
