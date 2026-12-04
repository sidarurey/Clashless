/** Analitiğe giden adresten paylaşım hash'ini (#p=…: ders kodları, meşgul saatler) çıkarır. */
export function stripHash<T extends { url: string }>(event: T): T {
  return { ...event, url: event.url.split('#')[0]! };
}
