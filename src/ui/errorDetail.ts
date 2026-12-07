/** Yapım kimliği: Vercel'de commit'in ilk 7 karakteri, yerelde "yerel" (vite.config.ts `define`). */
export const BUILD_ID: string = typeof __BUILD__ === 'string' ? __BUILD__ : 'yerel';
export const BUILD_DATE: string = typeof __BUILD_DATE__ === 'string' ? __BUILD_DATE__ : '';

const MAX = 240;

/**
 * Hata bildirimi için kopyalanacak metin: yalnız sürüm, hata türü ve mesaj. Adres (paylaşım linki), ders durumu ve
 * yığın izi bilerek eklenmez.
 */
export function errorDetail(error: unknown, build: string = BUILD_ID): string {
  const name = error instanceof Error ? error.name : 'Hata';
  const message = error instanceof Error ? error.message : String(error);
  const text = `Clashless ${build} · ${name}: ${message}`;
  return text.length > MAX ? `${text.slice(0, MAX - 1)}…` : text;
}
