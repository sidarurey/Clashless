/**
 * Workbox eklentisi: NetworkFirst ağa ulaşamayıp önbellekten yanıt verdiğinde yanıtı işaretler.
 * Site bu başlığı görünce "bu cihazda kaydedilen veri gösteriliyor" uyarısı çıkarır (useTerm/useTerms).
 * Not: service worker'a kopyalanırken kendi kendine yeterli olmalı (dış değişken kullanmaz).
 */
export async function markCachedResponse({
  cachedResponse,
}: {
  cachedResponse?: Response | undefined;
}): Promise<Response | null> {
  if (!cachedResponse) return null;
  const headers = new Headers(cachedResponse.headers);
  headers.set('x-clashless-cache', '1');
  return new Response(await cachedResponse.blob(), { status: cachedResponse.status, headers });
}
