import type { CourseOption } from '../solver/options.ts';
import type { CartItem, Preferences } from '../solver/solve.ts';

const MONTHS = [
  'Ocak',
  'Şubat',
  'Mart',
  'Nisan',
  'Mayıs',
  'Haziran',
  'Temmuz',
  'Ağustos',
  'Eylül',
  'Ekim',
  'Kasım',
  'Aralık',
];
const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return new Date(y, m - 1, d);
};
const DAY = 86_400_000;
/** "… kadar" için yönelme eki: Eylül'e, Ekim'e; diğer aylar 'a. */
const DATIVE = ["'a", "'a", "'a", "'a", "'a", "'a", "'a", "'a", "'e", "'e", "'a", "'a"];
const until = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}${DATIVE[d.getMonth()]} kadar`;

/** QR ile telefona aktarılan durum: gösterilen programın section'ları sabitlenir, telefonda aynısı açılır. */
export function lockedShareState(
  state: { termId: string; cart: CartItem[]; prefs: Preferences },
  options: CourseOption[],
) {
  const ids = new Map(options.map((o) => [o.courseCode, o.sectionIds]));
  return {
    ...state,
    cart: state.cart.map((i) =>
      ids.has(i.courseCode) ? { ...i, pinnedSectionIds: [...ids.get(i.courseCode)!] } : i,
    ),
  };
}

/** Kayıt takvimine göre kısa not; kayıt bittiyse null. */
export function countdownText(
  reg: { start: string; end: string; startTime?: string },
  now = new Date(),
): string | null {
  const at = reg.startTime ? `, açılış ${reg.startTime}` : '';
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = parse(reg.start);
  const end = parse(reg.end);
  const range =
    start.getMonth() === end.getMonth()
      ? `${start.getDate()}–${end.getDate()} ${MONTHS[end.getMonth()]}`
      : `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]}`;
  if (today < start) {
    const days = Math.round((start.getTime() - today.getTime()) / DAY);
    return days === 1
      ? `Ders kaydı yarın başlıyor (${range}${at}).`
      : `Ders kaydına ${days} gün kaldı (${range}${at}).`;
  }
  if (today > end) return null;
  if (today.getTime() === end.getTime()) return 'Ders kaydında bugün son gün.';
  if (today.getTime() === start.getTime()) {
    if (reg.startTime) {
      const [h, m] = reg.startTime.split(':').map(Number) as [number, number];
      if (now.getHours() * 60 + now.getMinutes() < h * 60 + m)
        return `Ders kaydı bugün başlıyor (açılış ${reg.startTime}).`;
    }
    return `Ders kaydı bugün başladı (${until(end)}).`;
  }
  return `Ders kaydı sürüyor (${until(end)}).`;
}

/** Bu uzunluktan sonra QR kodu sıklaşır; eski ya da düşük çözünürlüklü kameralar okuyamayabilir. */
export const LONG_LINK = 1000;
