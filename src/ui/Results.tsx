import type { Course } from '../data/schema.ts';
import { termLoad } from '../difficulty/estimate.ts';
import { useEffect, useId, useRef, useState } from 'react';
import { advisorText } from '../export/advisor.ts';
// Resim ve takvim dışa aktarması nadir kullanılır: ana pakete girmesin, düğmeye basınca yüklensin.
import type { TermDates } from '../export/ics.ts';
import type { Schedule, SolveResult } from '../solver/solve.ts';
import {
  campusChanges,
  registrationList,
  type RegistrationSets,
  scheduleKey,
  scheduleStats,
  SORT_LABELS,
  type SortKey,
  alternativesFor,
  labVariants,
} from '../solver/stats.ts';
import { DAY_NAMES, DAY_SHORT, hourLabel, slotsSentence, withDative } from './format.ts';
import { DayList } from './DayList.tsx';
import { download } from './files.ts';
import { tip } from './tip.ts';
import { WeeklyGrid } from './WeeklyGrid.tsx';

interface Props {
  /** Verilirse bildirim uygulamanın tek bildirim yerine gider. */
  onNotify?: (text: string) => void;
  result: SolveResult;
  courses: Course[];
  index: number;
  onIndex(i: number): void;
  /** Dönem tarihleri varsa "Takvime aktar" düğmesi çıkar. */
  termDates?: TermDates;
  /** "Bu section dolarsa": section'ı hariç tutup yeniden ara. */
  onExclude?(courseCode: string, sectionId: string): void;
  onPin?(courseCode: string, sectionId: string): void;
  /** G-193: danışman metnine ön koşul uyarısı */
  warnFor?(code: string): string | null;
  /** G-047: meşgul saatler tabloda gri */
  blocked?: { day: number; from: number; to: number; label?: string }[];
  /** "2026-2027 Bahar" — danışman metni ve resim başlığı */
  termLabel?: string;
  /** "Bu programı kilitle": gösterilen programın section'larını sabitle */
  onLock?(options: { courseCode: string; sectionIds: string[] }[]): void;
  onUnlock?(): void;
  /** Sepette sabitlenmiş section var */
  locked?: boolean;
  /** Sıralama ölçütü (verilmezse seçim gösterilmez) */
  sortKey?: SortKey;
  onSort?(key: SortKey): void;
  /** Favori programlar (scheduleKey) */
  favorites?: Set<string>;
  onToggleFavorite?(key: string): void;
  /** G-052: favori programı plan olarak kaydet */
  onSaveAsPlan?(schedule: Schedule): void;
  /** Yalnız favorileri göster / karşılaştır */
  favoritesOnly?: boolean;
  onFavoritesOnly?(value: boolean): void;
  onCompare?(): void;
  /** Kayıt listesini SIS sırasıyla (alttan / paket / seçmeli) gruplamak için */
  registrationSets?: RegistrationSets;
  /** Kayıt günü modunu aç */
  onRegistrationMode?(): void;
}

/** Yazı alanındayken ok tuşları imleci oynatır; program değiştirmez. */
const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** Telefonda paylaşım menüsü (WhatsApp, Instagram, galeri), olmazsa indirme. */
async function shareOrDownload(blob: Blob, filename: string, title: string) {
  const file = new File([blob], filename, { type: blob.type });
  if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return;
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return; // kullanıcı vazgeçti
    }
  }
  download(blob, filename);
}

const nowStamp = () =>
  new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

const sectionLabel = (courseCode: string, sectionIds: string[]) =>
  sectionIds
    .map((id) => id.slice(courseCode.length + 1))
    .sort()
    .join(' + ');

/** İki program arasında ders/section farkları: "CMPE 351: 01 → 02", bırakılan ya da eklenen ders. */
function sectionChangesBetween(current: Schedule, other: Schedule): string[] {
  const mine = new Map(current.options.map((o) => [o.courseCode, o]));
  const theirs = new Map(other.options.map((o) => [o.courseCode, o]));
  return [...new Set([...mine.keys(), ...theirs.keys()])].flatMap((code) => {
    const a = mine.get(code);
    const b = theirs.get(code);
    if (!a) return [`${code}: yalnız diğer programda`];
    if (!b) return [`${code}: yalnız bu programda`];
    const from = sectionLabel(code, a.sectionIds);
    const to = sectionLabel(code, b.sectionIds);
    return from === to ? [] : [`${code}: ${from} → ${to}`];
  });
}

export function Results({
  result,
  courses,
  index,
  onIndex,
  termDates,
  onExclude,
  onPin,
  warnFor,
  blocked,
  termLabel = '',
  onLock,
  onUnlock,
  locked = false,
  sortKey,
  onSort,
  favorites,
  onToggleFavorite,
  onSaveAsPlan,
  favoritesOnly = false,
  onFavoritesOnly,
  onCompare,
  onRegistrationMode,
  registrationSets,
  onNotify,
}: Props) {
  const [copied, setCopied] = useState(false);
  // Telefonda gün gün liste varsayılan: dar ekranda tablo hücreleri kesilir.
  const [view, setView] = useState<'tablo' | 'liste'>(() =>
    typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 640px)').matches
      ? 'liste'
      : 'tablo',
  );
  // Ref: hızlı kaydırmada touchend, durum güncellenmeden gelebilir.
  const touch = useRef<{ x: number; y: number } | null>(null);
  /** Ekran okuyucuya duyuru (kopyalandı vb.) */
  const [announce, setAnnounce] = useState('');
  const actId = useId();
  const [pngError, setPngError] = useState<string | null>(null);
  const n = result.schedules.length;
  const i = Math.min(index, n - 1);
  const current = result.schedules[i]!;
  const crossLab = current.options.some((o) => o.crossLab);
  const inSchedule = new Set(current.options.map((o) => o.courseCode));
  const load = termLoad(courses.filter((c) => inSchedule.has(c.code)));
  const stats = scheduleStats(current.options, courses);
  // Sonraki programla (sonuncudaysa öncekiyle) fark: sayfayı çevirmeden neyin değişeceğini görmek için.
  const otherIndex = n > 1 ? (i === n - 1 ? i - 1 : i + 1) : null;
  const other = otherIndex === null ? null : result.schedules[otherIndex]!;
  const otherStats = other ? scheduleStats(other.options, courses) : null;
  const sectionChanges = other ? sectionChangesBetween(current, other) : [];
  const campus = campusChanges(current.options, courses);
  // K-019: dayanıklılık — bulunan programlarda bu dersin başka section takımı yoksa section dolunca program bozulur
  const fragile = [...alternativesFor(current, result.schedules).entries()]
    .filter(([, alts]) => alts.length === 0)
    .map(([code]) => code);
  const key = scheduleKey(current);
  const isFav = favorites?.has(key) ?? false;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || typing(e.target)) return;
      // Açık bir pencere (ör. kayıt günü modu) varken arkadaki program değişmesin.
      if (document.querySelector('[aria-modal="true"]')) return;
      if (e.key === 'ArrowRight' && i < n - 1) onIndex(i + 1);
      else if (e.key === 'ArrowLeft' && i > 0) onIndex(i - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [i, n, onIndex]);

  const copy = async (text: string, done: string) => {
    try {
      await navigator.clipboard.writeText(text);
      if (onNotify) onNotify(done);
      else {
        setAnnounce(done);
        setTimeout(() => setAnnounce(''), 2500);
      }
      return true;
    } catch {
      window.prompt('Bu metni kopyala:', text);
      return false;
    }
  };

  return (
    <section className="results-panel">
      <div className="results-bar">
        <p className="results-count">
          <strong>{n} program bulundu</strong>
          {result.truncated && <span className="muted">En iyi {n} program gösteriliyor</span>}
        </p>
        <div className="pager">
          <button
            type="button"
            aria-label="Önceki program"
            {...tip('Önceki program (← tuşu)')}
            disabled={i === 0}
            onClick={() => onIndex(i - 1)}
          >
            ‹
          </button>
          <span className="pager-pos">
            {i + 1} / {n}
          </span>
          <button
            type="button"
            aria-label="Sonraki program"
            {...tip('Sonraki program (→ tuşu)')}
            disabled={i >= n - 1}
            onClick={() => onIndex(i + 1)}
          >
            ›
          </button>
        </div>
      </div>
      {(onSort || onToggleFavorite) && (
        <div className="results-tools">
          {onToggleFavorite && (
            <button
              type="button"
              className={`chip ${isFav ? 'chip-on' : ''}`}
              aria-pressed={isFav}
              {...tip(
                isFav
                  ? 'Favorilerden çıkarır'
                  : 'Beğendiğin programı favorilere ekler, sonra karşılaştırırsın',
              )}
              onClick={() => onToggleFavorite(key)}
            >
              {isFav ? '★ Favori' : '☆ Favori'}
            </button>
          )}
          {isFav && onSaveAsPlan && (
            <button type="button" className="chip" onClick={() => onSaveAsPlan(current)}>
              Plan olarak kaydet
            </button>
          )}
          {onFavoritesOnly && (favorites?.size ?? 0) > 0 && (
            <label className="check small">
              <input
                type="checkbox"
                checked={favoritesOnly}
                onChange={(e) => onFavoritesOnly(e.target.checked)}
              />
              {`Yalnız favoriler (${favorites!.size})`}
            </label>
          )}
          {onCompare && (favorites?.size ?? 0) >= 2 && (
            <button type="button" className="chip" onClick={onCompare}>
              Karşılaştır
            </button>
          )}
          {onSort && sortKey && (
            <label className="sort small">
              Sırala
              <select value={sortKey} onChange={(e) => onSort(e.target.value as SortKey)}>
                {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                  <option key={k} value={k}>
                    {SORT_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      {/* Program özeti: kart kart. Ekran okuyucu için kartlar arasında görünmez ayraç. */}
      <ul className="load stat-cards" data-testid="stats">
        <li>
          <b>{`${stats.weeklyHours} saat`}</b> haftalık ders
        </li>
        <li>
          <b>{`${stats.days} gün`}</b> kampüste
        </li>
        <li>
          {stats.gapHours ? (
            <>
              <b>{`${stats.gapHours} saat`}</b> boşluk
            </>
          ) : (
            <>
              <b>Boşluk</b> yok
            </>
          )}
        </li>
        {stats.earliest !== null && stats.latestEnd !== null && (
          <li>
            <b>{`${hourLabel(stats.earliest)}–${hourLabel(stats.latestEnd)}`}</b> saat aralığı
          </li>
        )}
        {stats.dayRanges.length > 1 && (
          <li className="day-ranges" data-testid="day-ranges">
            {stats.dayRanges.map((r) => `${DAY_SHORT[r.day]} ${r.from}–${r.to}`).join(' · ')}
          </li>
        )}
        {stats.ects > 0 && (
          <li>
            <b>{`${stats.ects}${stats.ectsUnknown ? '+' : ''} AKTS`}</b> toplam
          </li>
        )}
        {load.avgDifficulty !== null && (
          <li>
            <b>{`${load.avgDifficulty}/10`}</b> ortalama zorluk
          </li>
        )}
      </ul>
      {other && otherStats && otherIndex !== null && (
        <details className="schedule-difference">
          <summary>{otherIndex > i ? 'Sonraki programla farkı' : 'Önceki programla farkı'}</summary>
          <p className="small muted">{`Bu program (${i + 1}) → Program ${otherIndex + 1}`}</p>
          <ul>
            <li>{`Kampüs günü: ${stats.days} → ${otherStats.days}`}</li>
            <li>{`Ders arası boşluk: ${stats.gapHours} → ${otherStats.gapHours} saat`}</li>
            <li>{`Haftalık ders: ${stats.weeklyHours} → ${otherStats.weeklyHours} saat`}</li>
          </ul>
          {sectionChanges.length > 0 ? (
            <p>
              <b>Ders/section farkları:</b> {sectionChanges.join(' · ')}
            </p>
          ) : (
            <p className="small">Ders ve section listesi aynı.</p>
          )}
          <button type="button" className="secondary" onClick={() => onIndex(otherIndex)}>
            {`Program ${withDative(otherIndex + 1)} geç`}
          </button>
        </details>
      )}
      {load.avgDifficulty !== null && load.avgDifficulty >= 7 && (
        <p className="note">
          {`Bu dönem ağır görünüyor (ortalama zorluk ${load.avgDifficulty}/10). Seçmeli alıyorsan "Ders durumum" önerilerindeki kolay ve programına sığan (✓) derslere bak.`}
        </p>
      )}
      {result.complete === false && (
        <p className="note">
          Arama süresi doldu; bulunan en iyi programlar gösteriliyor. Birkaç section sabitlemek aramayı
          hızlandırır.
        </p>
      )}
      {current.droppedCourses.length > 0 && (
        <p className="note">Sığmadığı için bırakıldı: {current.droppedCourses.join(', ')}</p>
      )}
      {current.conflictSlots.length > 0 && (
        <p className="note note-conflict">
          Bu program danışman onayı gerektirir: {slotsSentence(current.conflictSlots)} çakışma var.
        </p>
      )}
      {crossLab && <p className="note">Başka section'ın labı seçildi; hoca onayı gerekir.</p>}
      {campus.map((x) => (
        <p key={`${x.day}-${x.hour}`} className="note">
          {`${DAY_NAMES[x.day]} ${hourLabel(x.hour)}: arada mola yok ve kampüs değişiyor (${x.from} → ${x.to}); yetişmek zor olabilir.`}
        </p>
      ))}
      {(() => {
        // G-038: yalnız lab/PS'i farklı programlar
        const v = labVariants(current, result.schedules);
        return v.length > 0 ? (
          <p className="small" data-testid="lab-variants">
            {`Aynı teori section'larıyla ${v.length} lab/PS çeşidi daha var: `}
            {v.slice(0, 5).map((j) => (
              <button key={j} type="button" className="link" onClick={() => onIndex(j)}>
                {`#${j + 1}`}
              </button>
            ))}
          </p>
        ) : null;
      })()}
      {n > 1 && fragile.length > 0 && (
        <p className="muted small" data-testid="fragile">
          {`Yedeksiz: ${fragile.join(', ')}. Bu derslerin section'ı dolarsa programın geri kalanı değişir.`}
        </p>
      )}
      <div className="action-main">
        {onRegistrationMode && (
          <button type="button" className="primary-cta" onClick={onRegistrationMode}>
            Kayıt günü modu
          </button>
        )}
        {(onLock || onUnlock) &&
          (locked ? (
            <button type="button" className="secondary" onClick={onUnlock}>
              Kilidi aç
            </button>
          ) : (
            <button
              type="button"
              className="secondary"
              {...tip("Bu programın section'larını sabitler; ders ekleyip çıkarınca program bozulmaz")}
              onClick={() =>
                onLock?.(current.options.map((o) => ({ courseCode: o.courseCode, sectionIds: o.sectionIds })))
              }
            >
              Bu programı kilitle
            </button>
          ))}
      </div>
      <div className="view-toggle" role="group" aria-label="Görünüm">
        <button type="button" aria-pressed={view === 'tablo'} onClick={() => setView('tablo')}>
          Tablo
        </button>
        <button type="button" aria-pressed={view === 'liste'} onClick={() => setView('liste')}>
          Gün gün
        </button>
      </div>
      <div
        data-testid="swipe-area"
        onTouchStart={(e) => {
          const t = e.touches[0];
          touch.current = t ? { x: t.clientX, y: t.clientY } : null;
        }}
        onTouchEnd={(e) => {
          const t = e.changedTouches[0];
          const start = touch.current;
          touch.current = null;
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          // Yatay ve belirgin kaydırma: program değiştir; dikey kaydırma sayfayı kaydırır.
          if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
          if (dx < 0 && i < n - 1) onIndex(i + 1);
          else if (dx > 0 && i > 0) onIndex(i - 1);
        }}
      >
        {/* G-106: yazdırınca üstte dönem, tarih ve özet */}
        <p className="print-only print-head" data-testid="print-head">
          {[
            termLabel,
            new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
            `${current.options.length} ders`,
            current.conflictSlots.length ? `${current.conflictSlots.length} saat çakışma` : 'çakışma yok',
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {view === 'tablo' ? (
          <WeeklyGrid
            options={current.options}
            courses={courses}
            conflictSlots={current.conflictSlots}
            onPin={onPin}
            onExclude={onExclude}
            blocked={blocked}
          />
        ) : (
          <DayList options={current.options} courses={courses} conflictSlots={current.conflictSlots} />
        )}
      </div>
      <div className="after-grid">
        <div className="action-group" role="group" aria-labelledby={`${actId}-copy`}>
          <span id={`${actId}-copy`} className="action-label">
            Kopyala
          </span>
          <button
            type="button"
            className="secondary"
            onClick={() =>
              copy(registrationList(current.options, registrationSets), 'Kayıt listesi kopyalandı')
            }
            {...tip("SIS'e girilecek ders ve section kodlarını sırayla kopyalar")}
          >
            Kayıt listesini kopyala
          </button>
          <button
            type="button"
            className="secondary"
            onClick={async () => {
              if (
                await copy(advisorText(current, courses, termLabel, warnFor), 'Danışman metni kopyalandı')
              ) {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }
            }}
          >
            {copied ? 'Kopyalandı' : 'Danışman için metni kopyala'}
          </button>
        </div>
        <div className="action-group" role="group" aria-labelledby={`${actId}-save`}>
          <span id={`${actId}-save`} className="action-label">
            İndir
          </span>
          {(['genis', 'hikaye'] as const).map((format) => (
            <button
              key={format}
              type="button"
              className="secondary"
              onClick={async () => {
                try {
                  setPngError(null);
                  const { gridLayout, renderPng } = await import('../export/png.ts');
                  const blob = await renderPng(
                    gridLayout(current.options, courses, current.conflictSlots),
                    termLabel || 'Ders programı',
                    format,
                  );
                  if (format === 'hikaye')
                    await shareOrDownload(blob, 'clashless-program-dikey.png', 'Ders programım');
                  else download(blob, 'clashless-program.png');
                } catch (e) {
                  setPngError(e instanceof Error ? e.message : 'Resim oluşturulamadı.');
                }
              }}
            >
              {format === 'genis' ? 'Resim olarak indir (PNG)' : 'Telefon için dikey resim'}
            </button>
          ))}
          {termDates && (
            <button
              type="button"
              className="secondary"
              onClick={async () => {
                try {
                  setPngError(null);
                  const { scheduleToIcs } = await import('../export/ics.ts');
                  const ics = scheduleToIcs(
                    current.options,
                    courses,
                    { ...termDates, calName: termLabel ? `Clashless · ${termLabel}` : 'Clashless' },
                    nowStamp(),
                  );
                  download(new Blob([ics], { type: 'text/calendar;charset=utf-8' }), 'clashless-program.ics');
                } catch {
                  setPngError('Takvim dosyası oluşturulamadı. Sayfayı yenileyip tekrar dene.');
                }
              }}
            >
              Takvime aktar (.ics)
            </button>
          )}
        </div>
        {pngError && (
          <p className="warn" role="alert">
            {pngError}
          </p>
        )}
        {onExclude && (
          <div className="plan-b">
            <p className="plan-b-text">
              <b>Kayıt günü bir section dolu çıkarsa</b> ona dokun: o section dışarıda bırakılır, sana hemen
              yeni program kurulur. İstediğin zaman geri alabilirsin.
            </p>
            {current.options.flatMap((o) =>
              o.sectionIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="chip"
                  aria-label={`${id} dolu`}
                  onClick={() => onExclude(o.courseCode, id)}
                >
                  {id} dolu
                </button>
              )),
            )}
          </div>
        )}
      </div>
      <p className="sr-only" role="status">
        {announce}
      </p>
    </section>
  );
}
