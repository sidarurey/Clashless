import { readRegistrationMarks } from '../state/deviceData.ts';
import { useEffect, useRef, useState } from 'react';
import type { Course } from '../data/schema.ts';
import type { Schedule } from '../solver/solve.ts';
import {
  alternativesFor,
  registrationGroups,
  registrationList,
  type RegistrationStep,
} from '../solver/stats.ts';
import { TEXT_SIZES, useTextSize } from './textSize.ts';
import { sectionsTimeLabel } from './timeSummary.ts';
import { LONG_LINK } from './registration.ts';
import { useWakeLock } from './wakeLock.ts';
import type { Check } from '../student/checks.ts';
import { tip } from './tip.ts';
import { QrCode } from './QrCode.tsx';
import { slotsSentence } from './format.ts';

interface Props {
  schedule: Schedule;
  schedules: Schedule[];
  courses: Course[];
  /** İşaretlerin dönem başına saklanması için */
  termId: string;
  termLabel: string;
  /** Telefona aktarmak için paylaşım linki (QR) */
  shareUrl: string;
  /** summary: kapanırken "3/5 ders SIS'te işaretli" notu (G-008) */
  onClose(summary?: string): void;
  /** SIS sırası: önce alttan (zorunlu tekrar), sonra dönem paketi, en son seçmeliler */
  retakes?: ReadonlySet<string>;
  electives?: ReadonlySet<string>;
  onSectionFull?(courseCode: string, sectionId: string, registered: Record<string, string[]>): void;
  undoLabel?: string;
  /** Kayıt öncesi son kontrol (✓/⚠) */
  checks?: Check[];
  onUndo?(): void;
}

const STEP_TITLES: Record<RegistrationStep, string> = {
  alttan: '1. Önce alttan dersler',
  paket: '2. Sonra dönem dersleri (paket)',
  secmeli: '3. En son seçmeliler',
};

/** Kayıt günü: büyük yazı, tek ekranda ders ve section kodları, tek tek kopyalama, dolarsa alternatif. */
export function RegistrationMode({
  schedule,
  schedules,
  courses,
  termId,
  termLabel,
  shareUrl,
  onClose,
  retakes,
  electives,
  onSectionFull,
  undoLabel,
  onUndo,
  checks,
}: Props) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const copiedTimerRef = useRef<number | null>(null);
  onCloseRef.current = onClose;
  const closeWithSummaryRef = useRef<() => void>(() => onClose());
  const [copied, setCopied] = useState('');
  // SIS'te eklenen dersler: ders kodu → işaretlendiği andaki section'lar. Yedeğe geçince diğer işaretler kalır.
  const [registered, setRegistered] = useRegistered(termId);
  const [textSize, setTextSize] = useTextSize();
  // Kayıt günü telefon elde: ekran kararmasın.
  useWakeLock();
  // G-019: internet giderse liste yine kullanılabilir; bunu söyle.
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false,
  );
  useEffect(() => {
    const on = () => setOffline(false);
    const off = () => setOffline(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  const shortIds = (code: string, ids: string[]) => ids.map((id) => id.slice(code.length + 1)).join(' + ');
  const doneCount = schedule.options.filter((o) => registered[o.courseCode]).length;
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return closeWithSummaryRef.current();
      // G-124: Tab sonda başa, Shift+Tab başta sona döner (odak kayıt modundan çıkmaz)
      if (e.key !== 'Tab' || !rootRef.current) return;
      const items = [
        ...rootRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (items.length === 0) return;
      const first = items[0]!;
      const last = items[items.length - 1]!;
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      others.forEach((el) => (el.inert = false));
      previous?.focus?.();
    };
  }, []);

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(`${what} kopyalandı`);
      if (copiedTimerRef.current !== null) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => {
        copiedTimerRef.current = null;
        setCopied('');
      }, 2000);
    } catch {
      window.prompt('Bu metni kopyala:', text);
    }
  };
  const short = (courseCode: string, id: string) => id.slice(courseCode.length + 1);
  const groups = registrationGroups(schedule.options, { retakes, electives }).map((g) => ({
    title: STEP_TITLES[g.step],
    options: g.options,
  }));
  // SIS sırasıyla işaretlenmemiş ilk ders: kayıt günü tek bakışta ne yapılacağı.
  const all = groups.flatMap((g) => g.options);
  const next = all.find((o) => !registered[o.courseCode]);
  const markedCount = all.filter((o) => registered[o.courseCode]).length;
  const closeWithSummary = () =>
    onCloseRef.current(
      markedCount > 0
        ? `Kayıt modu: ${markedCount}/${all.length} ders SIS'te eklendi olarak işaretli.`
        : undefined,
    );
  closeWithSummaryRef.current = closeWithSummary;

  return (
    <div
      ref={rootRef}
      className={`regmode regmode-text-${textSize}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="regmode-title"
    >
      <div className="regmode-inner">
        <div className="regmode-head">
          <h2 id="regmode-title">Kayıt günü</h2>
          <div className="regmode-size" role="group" aria-label="Yazı boyutu">
            <button
              type="button"
              className="secondary"
              aria-label="A− yazıyı küçült"
              {...tip('Yazıyı küçültür')}
              disabled={textSize === 0}
              onClick={() => setTextSize(textSize - 1)}
            >
              A−
            </button>
            <button
              type="button"
              className="secondary"
              aria-label="A+ yazıyı büyüt"
              {...tip('Yazıyı büyütür (bu cihazda hatırlanır)')}
              disabled={textSize === TEXT_SIZES - 1}
              onClick={() => setTextSize(textSize + 1)}
            >
              A+
            </button>
          </div>
          <button ref={closeRef} type="button" className="secondary" onClick={closeWithSummary}>
            Kapat
          </button>
        </div>
        <p className="muted small">{termLabel}</p>
        {offline && (
          <p className="note" role="status">
            İnternet yok; liste yine de kullanılabilir.
          </p>
        )}
        {schedule.conflictSlots.length > 0 && (
          <div className="note note-conflict regmode-approval" role="alert">
            <strong>Bu program danışman onayı gerektirir.</strong>{' '}
            {`${slotsSentence(schedule.conflictSlots)} çakışma var. Onay isteyen dersler: ${[
              ...new Set(schedule.conflictSlots.flatMap((s) => s.courses)),
            ].join(', ')}. SIS'te bu dersleri eklemeden önce onay al.`}
          </div>
        )}
        {undoLabel && onUndo && (
          <p className="note undo" role="status">
            {undoLabel}{' '}
            <button type="button" className="link" onClick={onUndo}>
              Geri al
            </button>
          </p>
        )}
        {checks && checks.length > 0 && (
          <section className="regmode-checks" aria-label="Son kontrol">
            <h3>Son kontrol</h3>
            <ul>
              {checks.map((c) => (
                <li key={c.text} className={c.ok ? 'check-ok' : 'check-warn'}>
                  <span aria-hidden="true">{c.ok ? '✓' : '⚠'}</span>
                  <span className="sr-only">{c.ok ? 'Tamam: ' : 'Dikkat: '}</span>
                  {c.text}
                </li>
              ))}
            </ul>
          </section>
        )}
        <div className="regmode-progress">
          <div className="regmode-progress-head">
            <p id="regmode-progress-label" role="status">
              {`Kayıt ilerlemesi: ${doneCount} / ${schedule.options.length} ders`}
            </p>
            <button
              type="button"
              className="link"
              onClick={() => setRegistered({})}
              disabled={Object.keys(registered).length === 0}
            >
              İşaretleri sıfırla
            </button>
          </div>
          <progress
            aria-labelledby="regmode-progress-label"
            max={Math.max(schedule.options.length, 1)}
            value={doneCount}
          />
          <p className="muted small">
            SIS'te eklediğin dersi işaretle. İşaretler yalnızca bu cihazda saklanır; SIS'e bir şey
            gönderilmez.
          </p>
        </div>
        <section className="regmode-next" aria-label="Sıradaki ders">
          {next ? (
            <>
              <p className="muted small">Sıradaki ders</p>
              <p className="regmode-next-code">{next.courseCode}</p>
              <p className="regmode-sections">
                {next.sectionIds.map((id) => short(next.courseCode, id)).join(' + ')}
              </p>
              <div className="regmode-next-actions">
                <button type="button" onClick={() => copy(next.courseCode, next.courseCode)}>
                  Kodu kopyala
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    copy(
                      next.sectionIds.map((id) => short(next.courseCode, id)).join(', '),
                      `${next.courseCode} section kodları`,
                    )
                  }
                >
                  Section'ları kopyala
                </button>
              </div>
            </>
          ) : (
            <p className="regmode-next-done">
              ✓ Hepsi SIS'te eklendi. Kayıt tamamlandı; danışman onayını unutma.{' '}
              <a
                href={`mailto:?subject=${encodeURIComponent(`${termLabel} ders kaydı`)}&body=${encodeURIComponent(`Merhaba Hocam,\n\n${termLabel} için ders kaydımı yaptım, onayınızı rica ederim:\n\n${registrationList(schedule.options, { retakes, electives })}\n`)}`}
              >
                Danışmana e-posta yaz
              </a>
            </p>
          )}
        </section>
        {groups.map((g) => (
          <section key={g.title}>
            {groups.length > 1 && <h3 className="regmode-step">{g.title}</h3>}
            <ol className="regmode-list">
              {g.options.map((o) => {
                const courseCodeCopied = copied === `${o.courseCode} kopyalandı`;
                return (
                  <li key={o.courseCode} aria-label={o.courseCode}>
                    <div className="regmode-row">
                      <button
                        type="button"
                        className="regmode-code"
                        aria-label={
                          courseCodeCopied
                            ? `${o.courseCode}, ✓ Kopyalandı`
                            : `${o.courseCode} kodunu kopyala`
                        }
                        {...tip('Ders kodunu panoya kopyalar; SIS arama kutusuna yapıştır')}
                        onClick={() => copy(o.courseCode, o.courseCode)}
                      >
                        <span className="regmode-code-label" aria-hidden="true">
                          {courseCodeCopied ? '✓ Kopyalandı' : o.courseCode}
                        </span>
                        <span className="regmode-code-reserve" aria-hidden="true">
                          ✓ Kopyalandı
                        </span>
                        <span className="regmode-code-icon" aria-hidden="true">
                          ⧉
                        </span>
                      </button>
                      <span className="regmode-sections">
                        {o.sectionIds.map((id) => short(o.courseCode, id)).join(' + ')}
                        {o.crossLab && <span className="regmode-crosslab"> · hoca onayı gerekir</span>}
                      </span>
                      <button
                        type="button"
                        className="secondary regmode-section-copy"
                        aria-label={`${o.courseCode} section'larını kopyala`}
                        onClick={() =>
                          copy(
                            o.sectionIds.map((id) => short(o.courseCode, id)).join(', '),
                            `${o.courseCode} section kodları`,
                          )
                        }
                      >
                        Kopyala
                      </button>
                      {onSectionFull && (
                        <button
                          type="button"
                          className="secondary regmode-full"
                          aria-label={`${o.courseCode} Section doldu`}
                          {...tip(
                            "SIS'te bu section doluysa: çıkarıp yeni program kurar; işaretli dersler sabit kalır",
                          )}
                          onClick={() => onSectionFull(o.courseCode, o.sectionIds[0]!, registered)}
                        >
                          Section doldu
                        </button>
                      )}
                    </div>
                    <label className="regmode-complete">
                      <input
                        type="checkbox"
                        aria-label={`${o.courseCode} SIS'te eklendi`}
                        checked={Boolean(registered[o.courseCode])}
                        onChange={(e) => {
                          const next = { ...registered };
                          if (e.target.checked) next[o.courseCode] = o.sectionIds;
                          else delete next[o.courseCode];
                          setRegistered(next);
                        }}
                      />
                      <span>SIS'te eklendi</span>
                    </label>
                    {registered[o.courseCode] &&
                      shortIds(o.courseCode, registered[o.courseCode]!) !==
                        shortIds(o.courseCode, o.sectionIds) && (
                        <p className="warn">
                          {`SIS'te ${shortIds(o.courseCode, registered[o.courseCode]!)} ile işaretledin; bu programda ${shortIds(o.courseCode, o.sectionIds)}. SIS'teki kaydını kontrol et.`}
                        </p>
                      )}
                    <p className="muted small">{byCode.get(o.courseCode)?.name}</p>
                    {byCode.get(o.courseCode) && (
                      <p className="muted small">
                        {sectionsTimeLabel(byCode.get(o.courseCode)!, o.sectionIds)}
                      </p>
                    )}
                    {(alts.get(o.courseCode) ?? []).length > 0 && (
                      <p className="small">
                        {'Dolarsa: '}
                        {/* K-004: yedek zinciri; programlar puan sırasında, diğer dersler aynen kalır */}
                        {alts
                          .get(o.courseCode)!
                          .slice(0, 3)
                          .map(
                            (ids, k) =>
                              `${alts.get(o.courseCode)!.length > 1 ? `${k + 1}. ` : ''}${ids.map((id) => short(o.courseCode, id)).join(' + ')}`,
                          )
                          .join(' · ')}
                      </p>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
        <p>
          <button
            type="button"
            className="secondary"
            onClick={() => copy(registrationList(schedule.options, { retakes, electives }), 'Liste')}
          >
            Tümünü kopyala
          </button>{' '}
          <button
            type="button"
            className="secondary regmode-print"
            {...tip('Listeyi ve QR kodunu tek sayfa, büyük yazıyla yazdırır')}
            onClick={() => window.print()}
          >
            Yazdır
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
        {/* K-003: SIS hata türüne göre yol */}
        <details className="regmode-help" data-testid="sis-errors">
          <summary>SIS hata verdi mi?</summary>
          <dl className="small">
            <dt>Section dolu</dt>
            <dd>
              Dersin satırındaki "Section doldu" düğmesine bas; o section çıkarılıp program yeniden kurulur.
            </dd>
            <dt>Kota / kontenjan</dt>
            <dd>
              Bölüm kotası dolmuş olabilir; aynı dersin başka section'ını dene, olmazsa danışmanına yaz.
            </dd>
            <dt>Ön koşul</dt>
            <dd>SIS ön koşulu sağlanmamış görüyor; dersi bırak ya da danışmandan onay iste.</dd>
            <dt>Zaman çakışması</dt>
            <dd>
              Önce aldığın bir dersin section'ı çakışıyor olabilir; listedeki section'ları kontrol et. Bilerek
              çakışma seçtiysen danışman onayı gerekir.
            </dd>
          </dl>
        </details>
        <div className="regmode-qr">
          <QrCode text={shareUrl} label="Telefona aktar: bu kodu telefonun kamerasıyla okut" size={180} />
          <p className="small">Telefonun kamerasıyla okut: aynı program telefonunda açılır.</p>
          {/* K-079: linkte ne var */}
          <p className="small muted" data-testid="qr-summary">
            Linkte: sepetindeki dersler, bu programın section'ları ve tercihlerin. Ders durumun ve kişisel
            bilgin yok.
          </p>
          <p>
            <button type="button" className="secondary" onClick={() => copy(shareUrl, 'Link')}>
              {copied === 'Link kopyalandı' ? '✓ Link kopyalandı' : 'Linki kopyala'}
            </button>
          </p>
          {shareUrl.length > LONG_LINK && (
            <p className="small muted">
              Link uzun; QR kodu okunmayabilir. Okunmazsa "Linki kopyala" ile linki ya da "Tümünü kopyala" ile
              listeyi kendine gönder.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

const STORE_KEY = (termId: string) => `clashless:kayit:${termId}`;

const readRegistered = readRegistrationMarks;

/** Dönem başına, cihazda kalıcı kayıt işaretleri (telefonda sekme kapansa da kaybolmaz). */
function useRegistered(termId: string) {
  const [state, setState] = useState(() => ({ termId, value: readRegistered(termId) }));
  const value = state.termId === termId ? state.value : readRegistered(termId);
  const set = (next: Record<string, string[]>) => {
    setState({ termId, value: next });
    try {
      if (Object.keys(next).length) localStorage.setItem(STORE_KEY(termId), JSON.stringify(next));
      else localStorage.removeItem(STORE_KEY(termId));
    } catch {
      // Depolama kapalı: işaretler bu açılışta çalışır, kalıcı olmaz.
    }
  };
  return [value, set] as const;
}
