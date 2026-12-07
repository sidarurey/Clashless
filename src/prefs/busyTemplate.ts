import type { BlockedTime } from '../solver/solve.ts';

/** K-042: meşgul saat şablonu bu cihazda saklanır; sonraki dönemde tek tıkla uygulanır. */
export const BUSY_TEMPLATE_KEY = 'clashless:mesgul-sablon';

export function saveBusyTemplate(list: BlockedTime[]): void {
  try {
    localStorage.setItem(BUSY_TEMPLATE_KEY, JSON.stringify(list));
  } catch {
    /* depolama kapalı */
  }
}

export function readBusyTemplate(): BlockedTime[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(BUSY_TEMPLATE_KEY) ?? '[]');
    return Array.isArray(v)
      ? v.filter(
          (b): b is BlockedTime =>
            typeof b === 'object' &&
            b !== null &&
            Number.isInteger(b.day) &&
            b.day >= 0 &&
            b.day <= 6 &&
            Number.isInteger(b.from) &&
            Number.isInteger(b.to) &&
            b.from <= b.to &&
            (b.label === undefined || typeof b.label === 'string'),
        )
      : [];
  } catch {
    return [];
  }
}
