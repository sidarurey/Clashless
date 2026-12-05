import { useEffect, useRef, useState } from 'react';
import type { Course } from '../data/schema.ts';
import type { Schedule } from '../solver/solve.ts';
import type { CartItem, Preferences } from '../solver/solve.ts';
import type { CourseOption } from '../solver/options.ts';
import { alternativesFor, registrationList } from '../solver/stats.ts';
import { QrCode } from './QrCode.tsx';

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
export function countdownText(reg: { start: string; end: string }, now = new Date()): string | null {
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
      ? `Ders kaydı yarın başlıyor (${range}).`
      : `Ders kaydına ${days} gün kaldı (${range}).`;
  }
  if (today > end) return null;
  if (today.getTime() === end.getTime()) return 'Ders kaydında bugün son gün.';
  if (today.getTime() === start.getTime()) return `Ders kaydı bugün başladı (${until(end)}).`;
  return `Ders kaydı sürüyor (${until(end)}).`;
}

interface Props {
  schedule: Schedule;
  schedules: Schedule[];
  courses: Course[];
  termLabel: string;
  /** Telefona aktarmak için paylaşım linki (QR) */
  shareUrl: string;
  onClose(): void;
  /** SIS sırası: önce alttan (zorunlu tekrar), sonra dönem paketi, en son seçmeliler */
  retakes?: Set<string>;
  electives?: Set<string>;
}

/** Kayıt günü: büyük yazı, tek ekranda ders ve section kodları, tek tek kopyalama, dolarsa alternatif. */
export function RegistrationMode({
  schedule,
  schedules,
  courses,
  termLabel,
  shareUrl,
  onClose,
  retakes,
  electives,
}: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [copied, setCopied] = useState('');
  const byCode = new Map(courses.map((c) => [c.code, c]));
  const alts = alternativesFor(schedule, schedules);

  // Yalnız açılışta: odağı pencereye al, arka planı etkisiz (inert) yap; kapanınca geri ver.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const others = [...document.body.querySelectorAll<HTMLElement>('body > *, .app > *')].filter(
      (el) => !el.contains(rootRef.current) && !rootRef.current?.contains(el),
    );
    others.forEach((el) => (el.inert = true));
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      others.forEach((el) => (el.inert = false));
      previous?.focus?.();
    };
  }, []);

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${what} kopyalandı`);
    } catch {
      window.prompt('Bu metni kopyala:', text);
    }
  };
  const short = (courseCode: string, id: string) => id.slice(courseCode.length + 1);
  // SIS önce alttan dersleri aldırır, sonra dönemin paketini seçtirir; seçmeliler en son (dolabilir).
  const isRetake = (code: string) => retakes?.has(code) ?? false;
  const isElective = (code: string) => !isRetake(code) && (electives?.has(code) ?? false);
  const groups = (
    retakes || electives
      ? [
          {
            title: '1. Önce alttan dersler',
            options: schedule.options.filter((o) => isRetake(o.courseCode)),
          },
          {
            title: '2. Sonra dönem dersleri (paket)',
            options: schedule.options.filter((o) => !isRetake(o.courseCode) && !isElective(o.courseCode)),
          },
          {
            title: '3. En son seçmeliler',
            options: schedule.options.filter((o) => isElective(o.courseCode)),
          },
        ]
      : [{ title: '', options: schedule.options }]
  ).filter((g) => g.options.length > 0);

  return (
    <div ref={rootRef} className="regmode" role="dialog" aria-modal="true" aria-labelledby="regmode-title">
      <div className="regmode-inner">
        <div className="regmode-head">
          <h2 id="regmode-title">Kayıt günü</h2>
          <button ref={closeRef} type="button" className="secondary" onClick={onClose}>
            Kapat
          </button>
        </div>
        <p className="muted small">{termLabel}</p>
        {groups.map((g) => (
          <section key={g.title}>
            {groups.length > 1 && <h3 className="regmode-step">{g.title}</h3>}
            <ol className="regmode-list">
              {g.options.map((o) => (
                <li key={o.courseCode} aria-label={o.courseCode}>
                  <div className="regmode-row">
                    <button
                      type="button"
                      className="regmode-code"
                      aria-label={`${o.courseCode} kodunu kopyala`}
                      onClick={() => copy(o.courseCode, o.courseCode)}
                    >
                      {o.courseCode} <span aria-hidden="true">⧉</span>
                    </button>
                    <span className="regmode-sections">
                      {o.sectionIds.map((id) => short(o.courseCode, id)).join(' + ')}
                    </span>
                  </div>
                  <p className="muted small">{byCode.get(o.courseCode)?.name}</p>
                  {(alts.get(o.courseCode) ?? []).length > 0 && (
                    <p className="small">
                      {'Dolarsa: '}
                      {alts
                        .get(o.courseCode)!
                        .slice(0, 4)
                        .map((ids) => ids.map((id) => short(o.courseCode, id)).join(' + '))
                        .join(' · ')}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </section>
        ))}
        <p>
          <button
            type="button"
            className="secondary"
            onClick={() => copy(registrationList(schedule.options), 'Liste')}
          >
            Tümünü kopyala
          </button>
        </p>
        <p className="sr-only" role="status">
          {copied}
        </p>
        <details className="regmode-help">
          <summary>Nasıl kullanılır?</summary>
          <ol className="small">
            <li>SIS'te ders kayıt ekranını aç.</li>
            <li>Ders koduna dokunup kopyala, SIS'te aramaya yapıştır.</li>
            <li>Listede yazan section'ı (ve varsa lab/PS'ini) seçip ekle.</li>
            <li>Section dolmuşsa "Dolarsa" satırındaki alternatifi dene; programın geri kalanı bozulmaz.</li>
          </ol>
          <p className="muted small">
            Clashless resmi değildir; kayıt SIS'te yapılır, son kontrol SIS'tedir.
          </p>
        </details>
        <div className="regmode-qr">
          <QrCode text={shareUrl} label="Telefona aktar: bu kodu telefonun kamerasıyla okut" size={180} />
          <p className="small">Telefonun kamerasıyla okut: aynı program telefonunda açılır.</p>
        </div>
      </div>
    </div>
  );
}
