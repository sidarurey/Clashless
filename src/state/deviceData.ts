// Cihazda ayrı anahtarlarda tutulan kayıt günü işaretleri ("clashless:kayit:<dönem>").
const PREFIX = 'clashless:kayit:';

/** İşareti olan dönemler, sıralı. Depolama kapalıysa boş. */
export function registrationMarkTerms(): string[] {
  try {
    const terms: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(PREFIX)) terms.push(key.slice(PREFIX.length));
    }
    return terms.sort();
  } catch {
    return [];
  }
}

/** Bütün dönemlerin kayıt günü işaretlerini siler. Depolama kapalıysa sessiz. */
export function clearRegistrationMarks(): void {
  for (const term of registrationMarkTerms()) {
    try {
      localStorage.removeItem(`${PREFIX}${term}`);
    } catch {
      /* yok say */
    }
  }
}

/** Bir dönemin kayıt işaretleri: ders kodu → SIS'te işaretlenen section'lar. Bozuk kayıtta boş. */
export function readRegistrationMarks(termId: string): Record<string, string[]> {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(`${PREFIX}${termId}`) ?? '{}');
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    return Object.fromEntries(
      Object.entries(raw).filter(
        (e): e is [string, string[]] => Array.isArray(e[1]) && e[1].every((x) => typeof x === 'string'),
      ),
    );
  } catch {
    return {};
  }
}
