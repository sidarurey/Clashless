import { useEffect, useRef, useState } from 'react';
import type { Course } from '../data/schema.ts';
import type { Schedule } from '../solver/solve.ts';
import { alternativesFor, registrationList } from '../solver/stats.ts';
import { QrCode } from './QrCode.tsx';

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

function progressKeyFor(termLabel: string, schedule: Schedule): string {
  const signature = schedule.options
    .map((option) => option.courseCode + ":" + option.sectionIds.slice().sort().join("+"))
    .sort()
    .join("|");
  return 'clashless:registration-progress:' + termLabel + ':' + signature;
}

function readCompleted(key: string, validCodes: Set<string>): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const saved: unknown = JSON.parse(window.sessionStorage.getItem(key) ?? '[]');
    if (!Array.isArray(saved)) return [];
    return Array.from(
      new Set(
        saved.filter(
          (code): code is string => typeof code === 'string' && validCodes.has(code),
        ),
      ),
    );
  } catch {
    return [];
  }
}

function saveCompleted(key: string, codes: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(codes));
  } catch {
    // Kayıt modu ilerlemesi tarayıcı depolaması kapalı olsa da açık kaldığı sürece çalışır.
  }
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
  const progressKey = progressKeyFor(termLabel, schedule);
  const courseCodes = new Set(schedule.options.map((option) => option.courseCode));
  const [progress, setProgress] = useState(() => ({
    key: progressKey,
    completed: readCompleted(progressKey, courseCodes),
  }));
  const completed = progress.key === progressKey ? progress.completed : [];
  const completedCodes = new Set(completed);
  const completedCount = completed.length;
  useEffect(() => {
    if (progress.key === progressKey) return;
    const validCodes = new Set(schedule.options.map((option) => option.courseCode));
    setProgress({ key: progressKey, completed: readCompleted(progressKey, validCodes) });
  }, [progress.key, progressKey, schedule]);
  const toggleCompleted = (courseCode: string) => {
    const current = progress.key === progressKey ? progress.completed : [];
    const next = current.includes(courseCode)
      ? current.filter((code) => code !== courseCode)
      : [...current, courseCode];
    saveCompleted(progressKey, next);
    setProgress({ key: progressKey, completed: next });
  };
  const resetProgress = () => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(progressKey);
      } catch {
        // Ekrandaki ilerleme yine de sıfırlanır.
      }
    }
    setProgress({ key: progressKey, completed: [] });
  };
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
        <div className="regmode-progress">
          <div className="regmode-progress-head">
            <p id="regmode-progress-label" role="status" aria-live="polite">
              Kayıt ilerlemesi: {completedCount} / {schedule.options.length} ders
            </p>
            <button
              type="button"
              className="link"
              onClick={resetProgress}
              disabled={completedCount === 0}
            >
              Sıfırla
            </button>
          </div>
          <progress
            aria-labelledby="regmode-progress-label"
            max={Math.max(schedule.options.length, 1)}
            value={completedCount}
          />
          <p className="muted small">İşaretlemeler bu sekmede, oturum boyunca saklanır.</p>
        </div>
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
                  <label className="regmode-complete">
                    <input
                      type="checkbox"
                      aria-label={o.courseCode + " SIS'te tamamlandı"}
                      checked={completedCodes.has(o.courseCode)}
                      onChange={() => toggleCompleted(o.courseCode)}
                    />
                    <span>SIS'te tamamlandı</span>
                  </label>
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
