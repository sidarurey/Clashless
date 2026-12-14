import { DEFAULT_PREFS } from './solver/solve.ts';
import { registrationReminderIcs } from './export/ics.ts';
import { download } from './ui/files.ts';
import { changedCourses, courseFingerprints } from './data/termDiff.ts';
import { retakeFirst } from './solver/retakeFirst.ts';
import { Toast } from './ui/Toast';
import { track } from '@vercel/analytics';
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useTerm } from './data/useTerm.ts';
import { useTerms } from './data/useTerms.ts';
import type { SolveRequest } from './solver/solve.ts';
import { fitsSchedule, scheduleKey, sortSchedules, weekendDays, type SortKey } from './solver/stats.ts';
import { loadSortKey, saveSortKey } from './ui/sortPref.ts';
import { BUILD_DATE, BUILD_ID } from './ui/errorDetail.ts';
import { refreshData } from './ui/refreshData.ts';
import { AssessmentCompare } from './ui/AssessmentCompare.tsx';
import { Glossary } from './ui/Glossary.tsx';
import { departmentCoverage } from './data/coverage.ts';
import { daysAgo, daysAgoText, scrollBehavior } from './ui/format.ts';
import { useSolver } from './solver/useSolver.ts';
import { useStore } from './state/store.ts';
import { readRegistrationMarks } from './state/deviceData.ts';
import type { CartItem } from './solver/solve.ts';
import { decodeState, encodeState } from './state/urlState.ts';
import { SAMPLE_CURRICULUM } from './demo/sampleCurriculum.ts';
import { parseCurriculum } from './student/parseCurriculum.ts';
import { buildStatus, prereqIpNoteFor, prereqWarningFor } from './student/status.ts';
import { preRegistrationChecks } from './student/checks.ts';
import { buildSuggestions, requiredRetakes } from './student/suggestions.ts';
import { Cart } from './ui/Cart.tsx';
import { CourseDetailCard } from './ui/CourseDetailCard.tsx';
import { DifficultyBadge } from './ui/DifficultyBadge.tsx';
import { CourseSearch } from './ui/CourseSearch.tsx';
import { DiagnosisPanel } from './ui/Diagnosis.tsx';
import { ExcludedBar } from './ui/ExcludedBar.tsx';
import { InstallHint } from './ui/InstallHint.tsx';
import { DeviceData } from './ui/DeviceData.tsx';
import { MobileNav, type Section } from './ui/MobileNav.tsx';
import { ThemeToggle } from './ui/ThemeToggle.tsx';
import { Plans } from './ui/Plans.tsx';
import { lockedShareState, termCountdown } from './ui/registration.ts';
import { PreferencesPanel } from './ui/Preferences.tsx';
import { Results } from './ui/Results.tsx';
import { TermSelect } from './ui/TermSelect.tsx';
import { WeeklyGrid } from './ui/WeeklyGrid.tsx';

const HASH_PREFIX = '#p=';

function formatDate(iso: string): string {
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Geniş ekran (iki sütun): tercihler açık başlar, alt gezinme çubuğu gizlidir. */
const isWide = () =>
  typeof window.matchMedia !== 'function' || window.matchMedia('(min-width: 960px)').matches;

/** Telefonda alt çubuktan bölüme git; tercihler kapalıysa aç. */
// G-169: kayıt modu ve karşılaştırma açılınca yüklenir (ana paket küçük kalır).
const Compare = lazy(() => import('./ui/Compare.tsx').then((m) => ({ default: m.Compare })));
const MyStatus = lazy(() => import('./ui/MyStatus.tsx').then((m) => ({ default: m.MyStatus })));
const RegistrationMode = lazy(() =>
  import('./ui/RegistrationMode.tsx').then((m) => ({ default: m.RegistrationMode })),
);

function goTo(section: Section) {
  const el = document.getElementById(section);
  if (!el) return;
  if (el instanceof HTMLDetailsElement) el.open = true;
  el.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
}

/** G-036: "Daha uzun ara" süre bütçesi */
const LONG_SEARCH_MS = 5000;

/** K-081: "Ders durumum" bölümünü açıp içindeki alana (yapıştırma ya da bölüm seçimi) odaklan. */
function openStatus(selector: 'textarea' | 'select') {
  const box = document.querySelector<HTMLDetailsElement>('details.mystatus');
  if (!box) return;
  box.open = true;
  requestAnimationFrame(() => {
    const el = box.querySelector<HTMLElement>(selector);
    el?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
    el?.focus({ preventScroll: true });
  });
}

/** Bugünün yerel tarihi, "2027-01-18" */
const localDate = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

const clearHash = () => history.replaceState(null, '', window.location.pathname + window.location.search);

interface PendingLink {
  encoded: string;
  termId: string;
}

/** Açılıştaki paylaşım linki; dönem listesi ve dönem verisi gelene kadar bekletilir, bir kez uygulanır. */
function readPendingLink(): PendingLink | null | 'invalid' {
  if (!window.location.hash.startsWith(HASH_PREFIX)) return null;
  const encoded = window.location.hash.slice(HASH_PREFIX.length);
  const r = decodeState(encoded, new Set());
  return r ? { encoded, termId: r.state.termId } : 'invalid';
}

export default function App() {
  const store = useStore();
  const { terms, error: termsError, fromCache: termsFromCache, loaded: termsLoaded } = useTerms();
  const [initialLink] = useState(readPendingLink);
  const pending = useRef<PendingLink | null>(initialLink === 'invalid' ? null : initialLink);
  const [notice, setNotice] = useState<string | null>(
    initialLink === 'invalid' ? 'Paylaşım linki okunamadı; bozuk ya da eksik kopyalanmış olabilir.' : null,
  );
  // G-165: dolu sepet linkle sessizce ezilmez; önce sorulur.
  const [linkAsk, setLinkAsk] = useState<{
    state: Parameters<typeof store.replace>[0];
    unknown: string[];
  } | null>(null);
  const [index, setIndex] = useState(0);
  const [updateReady, setUpdateReady] = useState(false);
  useEffect(() => {
    const on = () => setUpdateReady(true);
    window.addEventListener('clashless:update', on);
    return () => window.removeEventListener('clashless:update', on);
  }, []);
  const [copied, setCopied] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout>>();
  const notify = (text: string) => {
    setFlash(text);
    clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash(null), 2500);
  };
  useEffect(() => () => clearTimeout(flashTimer.current), []);
  // G-156: yakalanmamış hata sessizce kaybolmasın; kişisel veri ya da ayrıntı göstermeden nazik not.
  useEffect(() => {
    const on = () => {
      setFlash('Bir şey ters gitti. Sorun sürerse sayfayı yenile; sepetin bu cihazda duruyor.');
      clearTimeout(flashTimer.current);
      flashTimer.current = setTimeout(() => setFlash(null), 6000);
    };
    window.addEventListener('unhandledrejection', on);
    return () => window.removeEventListener('unhandledrejection', on);
  }, []);

  useEffect(() => {
    if (initialLink === 'invalid') clearHash();
  }, [initialLink]);

  // Açık sekmeye yapıştırılan paylaşım linki (M16): yeni bağlantıyı beklet ve dönem/sepet adımlarını yeniden çalıştır.
  const [linkTick, setLinkTick] = useState(0);
  useEffect(() => {
    const onHash = () => {
      const l = readPendingLink();
      if (l === null) return;
      if (l === 'invalid') {
        setNotice('Paylaşım linki okunamadı; bozuk ya da eksik kopyalanmış olabilir.');
        clearHash();
        return;
      }
      pending.current = l;
      setLinkTick((n) => n + 1);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Dönem seçimi: paylaşım linki > kayıtlı seçim > en yeni dönem.
  useEffect(() => {
    if (terms.length === 0) return;
    const p = pending.current;
    if (p && !terms.some((t) => t.id === p.termId)) {
      setNotice(`Bu paylaşım linki artık listede olmayan bir döneme (${p.termId}) ait.`);
      pending.current = null;
      clearHash();
    }
    const wanted = [pending.current?.termId, store.termId].find((id) => id && terms.some((t) => t.id === id));
    const next = wanted ?? terms[0]!.id;
    if (next !== store.termId) store.setTerm(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terms, linkTick]);

  const { term, error: termError, loading, fromCache } = useTerm(store.termId);

  // Paylaşım linkini, linkin dönemi yüklendiğinde bir kez uygula (bilinmeyen dersleri ayıklayarak).
  useEffect(() => {
    const p = pending.current;
    if (!term || !p || term.id !== p.termId) return;
    const r = decodeState(p.encoded, new Set(term.courses.map((c) => c.code)));
    if (r) {
      const same =
        store.cart.map((c) => c.courseCode).join() === r.state.cart.map((c) => c.courseCode).join();
      if (store.cart.length > 0 && !same) setLinkAsk({ state: r.state, unknown: r.unknownCourses });
      else applyLink(r.state, r.unknownCourses);
    }
    pending.current = null;
    clearHash();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, linkTick]);

  function applyLink(state: Parameters<typeof store.replace>[0], unknown: string[]) {
    store.replace(state);
    if (unknown.length) setNotice(`${unknown.length} ders bu dönemde bulunamadı: ${unknown.join(', ')}`);
  }

  const courses = useMemo(() => term?.courses ?? [], [term]);

  // K-053: sepetteki ya da kayıtlı plandaki derslerin saati yeni veriyle değiştiyse söyle.
  useEffect(() => {
    if (!term) return;
    const key = `clashless:izler:${term.id}`;
    const codes = new Set([
      ...store.cart.map((i) => i.courseCode),
      ...store.savedPlans.filter((p) => p.termId === term.id).flatMap((p) => p.cart.map((i) => i.courseCode)),
    ]);
    const now = courseFingerprints(term.courses, codes);
    let before: Record<string, string> = {};
    try {
      before = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, string>;
    } catch {
      /* bozuk kayıt: yeniden yazılır */
    }
    const changed = changedCourses(before, now);
    if (changed.length)
      setNotice(
        `Saati değişen dersler: ${changed.join(', ')}. Ders verisi güncellendi; programını ve kayıtlı planlarını kontrol et.`,
      );
    try {
      localStorage.setItem(key, JSON.stringify({ ...before, ...now }));
    } catch {
      /* depolama dolu ya da kapalı */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, store.cart, store.savedPlans]);
  const termWeekendDays = useMemo(() => weekendDays(courses), [courses]);
  // G-036: süre dolunca "Daha uzun ara" aynı sepeti 5 sn bütçeyle yeniden arar; sepet/tercih değişince söner.
  const [longSearch, setLongSearch] = useState(false);
  useEffect(() => setLongSearch(false), [store.cart, store.prefs]);
  const req: SolveRequest | null = useMemo(
    () =>
      term && store.cart.length
        ? {
            courses,
            cart: store.cart,
            prefs: store.prefs,
            ...(longSearch ? { timeBudgetMs: LONG_SEARCH_MS } : {}),
          }
        : null,
    [term, courses, store.cart, store.prefs, longSearch],
  );
  const solver = useSolver(req);
  const [sortKey, setSortKeyState] = useState<SortKey>(loadSortKey);
  const setSortKey = (k: SortKey) => {
    setSortKeyState(k);
    saveSortKey(k);
  };

  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [regMode, setRegMode] = useState(false);
  // Gösterilen liste: seçilen ölçüte göre sıralı; istenirse yalnız favoriler (favori yoksa hepsi).
  const allSchedules = useMemo(() => solver.result?.schedules ?? [], [solver.result]);
  const favoriteSet = useMemo(() => {
    const present = new Set(allSchedules.map(scheduleKey));
    return new Set(store.favorites.filter((k) => present.has(k)));
  }, [allSchedules, store.favorites]);
  const view = useMemo(() => {
    if (!solver.result) return null;
    const sorted = sortSchedules(solver.result.schedules, sortKey, courses);
    const favs = favoritesOnly ? sorted.filter((s) => favoriteSet.has(scheduleKey(s))) : sorted;
    return { ...solver.result, schedules: favs.length ? favs : sorted };
  }, [solver.result, sortKey, courses, favoritesOnly, favoriteSet]);
  useEffect(() => setIndex(0), [solver.result, sortKey, favoritesOnly]);
  // Yalnız favoriler açıkken favori listesi değişince başa dön; favori kalmadıysa süzgeci kapat.
  useEffect(() => {
    if (!favoritesOnly) return;
    if (favoriteSet.size === 0) setFavoritesOnly(false);
    setIndex(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favoriteSet]);

  // Çerezsiz kullanım sayacı: aynı sepet için bir kez; ders kodu ya da kişisel veri gönderilmez.
  const tracked = useRef('');
  useEffect(() => {
    if (!solver.result?.schedules.length) return;
    const key = store.cart.map((c) => c.courseCode).join('|');
    if (tracked.current === key) return;
    tracked.current = key;
    track('program_olusturuldu', { dersSayisi: store.cart.length });
  }, [solver.result, store.cart]);

  const shown = view?.schedules[Math.min(index, (view?.schedules.length ?? 1) - 1)];
  const inCart = useMemo(() => new Set(store.cart.map((c) => c.courseCode)), [store.cart]);

  // Gösterilen programa sığar mı? (arama ve seçmeli önerileri için; ders başına bir kez hesaplanır)
  const fits = useMemo(() => {
    if (!shown) return undefined;
    const cache = new Map<string, boolean>();
    const byCode = new Map(courses.map((c) => [c.code, c]));
    return (code: string) => {
      if (!cache.has(code)) {
        const c = byCode.get(code);
        cache.set(code, c ? fitsSchedule(c, shown.options) : false);
      }
      return cache.get(code)!;
    };
  }, [shown, courses]);

  // Sepetten çıkarma ve temizleme geri alınabilir.
  // Not 10 sn görünür; sonradan yapılan eklemeleri yanlışlıkla geri almasın diye kısa tutulur.
  const [undo, setUndo] = useState<{ label: string; restore(): void } | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout>>();
  const excludedItems = store.cart.flatMap((c) =>
    (c.excludedSectionIds ?? []).map((sectionId) => ({ courseCode: c.courseCode, sectionId })),
  );
  const offerUndo = (label: string, restore?: () => void) => {
    const cart: CartItem[] = store.cart;
    setUndo({ label, restore: restore ?? (() => store.setCart(cart)) });
    clearTimeout(undoTimer.current);
    undoTimer.current = setTimeout(() => setUndo(null), 10_000);
  };
  useEffect(() => () => clearTimeout(undoTimer.current), []);
  // Dönem değişince geri alma eski dönemin sepetini yeni döneme yazmasın.
  useEffect(() => setUndo(null), [store.termId]);
  const removeCourse = (code: string) => {
    offerUndo(`${code} çıkarıldı.`);
    store.removeCourse(code);
  };
  const clearCart = () => {
    offerUndo(`Sepet temizlendi (${store.cart.length} ders).`);
    store.clearCart();
  };
  const restoreUndo = () => {
    if (!undo) return;
    clearTimeout(undoTimer.current);
    undo.restore();
    setUndo(null);
  };
  const excludeRegistrationSection = (
    code: string,
    sectionId: string,
    registered: Record<string, string[]>,
  ) => {
    const previous: CartItem[] = structuredClone(store.cart);
    offerUndo(`${code} için ${sectionId.slice(code.length + 1)} dolu sayıldı.`, () =>
      store.setCart(previous),
    );
    store.setCart(
      store.cart.map((item) => {
        const sectionIds = registered[item.courseCode];
        return item.courseCode !== code && sectionIds ? { ...item, pinnedSectionIds: [...sectionIds] } : item;
      }),
    );
    store.excludeSection(code, sectionId);
  };
  const cartEcts = store.cart.reduce((sum, i) => {
    const c = courses.find((x) => x.code === i.courseCode);
    return sum + (c?.ects ?? c?.detail?.ects ?? 0);
  }, 0);
  const ectsOver = store.ectsLimit !== null && cartEcts > store.ectsLimit;
  // Kilitli: gösterilen programın her dersi tam o section'larla sabitli (elle tek sabit kilit sayılmaz).
  const locked =
    !!shown &&
    shown.options.every((o) => {
      const pins = store.cart.find((i) => i.courseCode === o.courseCode)?.pinnedSectionIds ?? [];
      return pins.length === o.sectionIds.length && o.sectionIds.every((id) => pins.includes(id));
    });

  // G-017: ekle-bırak modu — SIS'te kayıtlı işaretlenen dersler sabitlenir, yalnız yeni derslere aranır.
  const marks = term && !regMode ? readRegistrationMarks(term.id) : {};
  const markedCodes = Object.keys(marks).filter((c) => marks[c]!.length && courses.some((x) => x.code === c));
  const addDropPending = markedCodes.some((c) => {
    const pins = store.cart.find((i) => i.courseCode === c)?.pinnedSectionIds ?? [];
    return pins.length !== marks[c]!.length || !marks[c]!.every((id) => pins.includes(id));
  });
  const startAddDrop = () => {
    const before = { termId: store.termId, cart: store.cart, prefs: store.prefs };
    offerUndo('Ekle-bırak modu: kayıtlı dersler sabitlendi.', () => store.replace(before));
    for (const c of markedCodes) if (!store.cart.some((i) => i.courseCode === c)) store.addCourse(c, true);
    useStore.getState().lockSchedule(markedCodes.map((c) => ({ courseCode: c, sectionIds: marks[c]! })));
  };

  // Öğrenci durumu (yalnızca tarayıcıda): geçilenleri gizle, durum etiketleri ve uyarılar.
  const status = useMemo(
    () => (store.curriculumText ? buildStatus(parseCurriculum(store.curriculumText)) : null),
    [store.curriculumText],
  );
  const slotCodes = useMemo(
    () =>
      status && term
        ? new Set(buildSuggestions(status, term).electiveSlots.flatMap((e) => e.options))
        : undefined,
    [status, term],
  );
  // SIS sırası: alttan (ders durumundan), seçmeli (sepette isteğe bağlı), geri kalanı dönem paketi.
  const registrationSets = {
    retakes: status ? requiredRetakes(status) : undefined,
    electives: new Set(store.cart.filter((i) => !i.required).map((i) => i.courseCode)),
  };
  const retakeFirstList = useMemo(
    () =>
      registrationSets.retakes
        ? retakeFirst(
            courses,
            store.cart.map((i) => i.courseCode),
            registrationSets.retakes,
          )
        : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [courses, store.cart, status],
  );
  // Kalınan (F) zorunlu ve bu dönem açılan dersler: dönem ya da ders durumu değişince sepette zorunlu olsun.
  // Seçmeliden kalınan ders zorunlu değil (başka seçmeli alınabilir): yalnızca boşluğu yeniden açılır.
  useEffect(() => {
    if (!term || !status) return;
    const offered = new Set(term.courses.map((c) => c.code));
    for (const code of requiredRetakes(status)) {
      if (!offered.has(code)) continue;
      const key = `${term.id}:${code}`;
      if (useStore.getState().autoAdded.includes(key)) continue; // bir kez eklendi; kullanıcı çıkardıysa saygı göster
      const inCartItem = useStore.getState().cart.find((c) => c.courseCode === code);
      if (!inCartItem) store.addCourse(code, true);
      else if (!inCartItem.required) store.setCourseRequired(code, true);
      store.markAutoAdded(key);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, status]);

  const { hidden, badges } = useMemo(() => {
    const retakes = status ? requiredRetakes(status) : new Set<string>();
    const hidden = new Set<string>();
    const badges = new Map<string, string[]>();
    for (const c of courses) {
      const list: string[] = [];
      const st = status?.states.get(c.code);
      if (st === 'passed-locked' || st === 'in-progress') hidden.add(c.code);
      if (st === 'passed-retakeable') list.push('Tekrar alınabilir');
      if (st === 'failed') list.push(retakes.has(c.code) ? 'Alttan' : 'Kalınan seçmeli');
      if (status?.ineligible.has(c.code)) list.push('SIS: uygun değil');
      if (status && prereqWarningFor(c, status)) list.push('Ön koşul eksik');
      if (c.difficulty) list.push(`Zorluk ${c.difficulty.overall}/10`);
      if (list.length) badges.set(c.code, list);
    }
    return { hidden, badges };
  }, [courses, status]);

  const canNativeShare = typeof navigator.share === 'function';
  // K-091: tercihler linke istenirse eklenir (eklenmezse alıcı kendi varsayılanlarını görür)
  const [sharePrefs, setSharePrefs] = useState(true);
  const shareUrl = () =>
    `${window.location.origin}${window.location.pathname}${HASH_PREFIX}${encodeState(
      sharePrefs ? store : { termId: store.termId, cart: store.cart, prefs: DEFAULT_PREFS },
    )}`;
  const countdown = term ? termCountdown(term) : null;
  const share = async () => {
    const url = shareUrl();
    // Telefonda cihazın paylaşım menüsü (WhatsApp vb.); yoksa ya da hata verirse panoya kopyala.
    if (canNativeShare) {
      try {
        await navigator.share({ title: 'Clashless — ders programım', url });
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      notify('Paylaşım linki kopyalandı');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Bu linki kopyala:', url);
    }
  };

  // Kayıt öncesi son kontrol (kayıt modunda): yalnız kayıt modu açıkken hesaplanır.
  const regChecks = (() => {
    if (!regMode || !shown) return undefined;
    const sugg = status && term ? buildSuggestions(status, term) : null;
    return preRegistrationChecks({
      scheduleCodes: shown.options.map((o) => o.courseCode),
      droppedCodes: shown.droppedCourses,
      conflictHours: shown.conflictSlots.length,
      retakes: sugg?.autoRequired ?? [],
      electiveSlots: sugg ? sugg.electiveSlots : null,
      ects: cartEcts,
      ectsLimit: store.ectsLimit,
      prereqMissing: status
        ? store.cart
            .map((i) => i.courseCode)
            .filter((code) => {
              const c = courses.find((x) => x.code === code);
              return Boolean(c && prereqWarningFor(c, status));
            })
        : [],
    });
  })();

  // Liste boş geldiyse beklenecek dönem yok: iskelet kalkar.
  const booting = !term && !termsError && !termError && !(termsLoaded && terms.length === 0);

  return (
    <div className="app">
      <header className="top">
        <h1 className="brand">Clashless</h1>
        <p className="tagline">Bilgi'nin dersleri, senin programın.</p>
        {terms.length > 0 && <TermSelect terms={terms} value={store.termId} onChange={store.setTerm} />}
        <ThemeToggle />
      </header>
      {/* G-167: dönem listesi gelmeden düzen çizilmez; sonradan eklenen bantlar sayfayı kaydırmasın (CLS). */}
      {booting ? (
        <div className="skeleton-wrap boot" aria-busy="true" data-testid="skeleton">
          <p className="muted">Yükleniyor…</p>
          <div className="skeleton skeleton-grid" aria-hidden="true" />
        </div>
      ) : (
        <>
          {countdown && (
            <p className="note countdown" role="status">
              {countdown}
              {term?.registration && localDate() < term.registration.start && (
                <>
                  {' '}
                  <button
                    type="button"
                    className="link"
                    onClick={() =>
                      download(
                        new Blob([registrationReminderIcs(term.registration!, term.label)], {
                          type: 'text/calendar',
                        }),
                        'clashless-kayit-gunu.ics',
                      )
                    }
                  >
                    Kayıt gününü takvimime ekle
                  </button>
                </>
              )}
            </p>
          )}
          {/* Kimlik veriden önce bilinir: bant veri gelince belirip sayfayı kaydırmasın (G-167, CLS). */}
          {(term ? term.demo : terms.find((t) => t.id === store.termId)?.demo) && (
            <p className="note note-demo" role="status">
              <b>Örnek dönem:</b> ders saatleri, hocalar ve zorluk puanları uydurmadır; siteyi denemek için.
              Gerçek dönem verisi eklenince bu dönem listeden kalkar.
            </p>
          )}

          {/* K-058: en yeni dönem değilse arşiv bandı */}
          {term &&
            !term.demo &&
            terms &&
            terms.length > 1 &&
            [...terms].sort((x, y) => y.id.localeCompare(x.id))[0]!.id !== term.id && (
              <p className="note" role="status" data-testid="archive-band">
                <b>Arşiv dönemi:</b> {term.label}. Kayıt için güncel dönemi seç.
              </p>
            )}
          <div className="layout">
            <aside className="side" id="dersler">
              {notice && (
                <p className="note" role="status">
                  {notice}
                </p>
              )}
              {linkAsk && (
                <div className="note link-ask" role="alert">
                  <p>
                    <b>Bu bir arkadaşının planı.</b>{' '}
                    {`Bu link şu dersleri içeriyor: ${linkAsk.state.cart.map((c) => c.courseCode).join(', ') || 'ders yok'}. Kendi sepetine kopyalarsan şu anki sepetin (${store.cart.length} ders) değişir; geri alabilirsin.`}
                  </p>
                  <p>
                    <button
                      type="button"
                      onClick={() => {
                        const before = structuredClone({
                          termId: store.termId,
                          cart: store.cart,
                          prefs: store.prefs,
                        });
                        applyLink(linkAsk.state, linkAsk.unknown);
                        setLinkAsk(null);
                        offerUndo('Linkteki program yüklendi.', () => store.replace(before));
                      }}
                    >
                      Kendi sepetime kopyala
                    </button>{' '}
                    <button type="button" className="secondary" onClick={() => setLinkAsk(null)}>
                      Vazgeç
                    </button>
                  </p>
                </div>
              )}
              {term && (
                <Suspense fallback={<p className="muted small">Yükleniyor…</p>}>
                  <MyStatus
                    term={term}
                    text={store.curriculumText}
                    remember={store.rememberStatus}
                    inCart={inCart}
                    onLoad={store.setCurriculum}
                    onClear={store.clearStatus}
                    onAdd={store.addCourse}
                    onBuilt={() => requestAnimationFrame(() => goTo('program'))}
                    warnFor={(code) => {
                      const c = courses.find((x) => x.code === code);
                      return status && c ? prereqWarningFor(c, status) : null;
                    }}
                    sample={term.demo ? SAMPLE_CURRICULUM : undefined}
                    programChoice={store.programChoice}
                    onProgram={store.setProgramChoice}
                    onSwap={(from, to) => {
                      offerUndo(`${from} yerine ${to} eklendi.`);
                      store.removeCourse(from);
                      store.addCourse(to, false);
                    }}
                    fits={fits}
                  />
                </Suspense>
              )}
              <CourseSearch
                courses={courses}
                inCart={inCart}
                onAdd={(code) => store.addCourse(code)}
                hidden={hidden}
                badges={badges}
                fits={fits}
                slotCodes={slotCodes}
              />
              {store.cart.length > 0 && (
                <div className="cart-head">
                  <span className="small">
                    {store.cart.length} ders{cartEcts > 0 && ` · ${cartEcts} AKTS`}
                    {cartEcts > 0 && store.ectsLimit === null && (
                      <span className="muted"> (standart dönem yükü 30 AKTS)</span>
                    )}
                  </span>
                  <label className="ects-limit small">
                    <span>AKTS sınırın</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={60}
                      placeholder="—"
                      aria-describedby={ectsOver ? 'ects-over' : undefined}
                      aria-invalid={ectsOver || undefined}
                      value={store.ectsLimit ?? ''}
                      onChange={(e) => {
                        const n = Number(e.target.value);
                        store.setEctsLimit(e.target.value && n > 0 ? Math.min(60, n) : null);
                      }}
                    />
                  </label>
                  <button type="button" className="link" onClick={clearCart}>
                    Sepeti temizle
                  </button>
                </div>
              )}
              {ectsOver && (
                <p id="ects-over" className="warn" role="status">
                  {`Sepet AKTS sınırını aşıyor (${cartEcts} > ${store.ectsLimit}). İsteğe bağlı bir dersi çıkar ya da danışmanına sor.`}
                </p>
              )}
              <Cart
                items={store.cart}
                courses={courses}
                chosen={shown?.options ?? []}
                onRemove={removeCourse}
                onToggleRequired={store.toggleRequired}
                onCrossLab={store.setAllowCrossLab}
                onPin={store.pinSection}
                onExclude={store.excludeSection}
                onMove={store.moveOptional}
                extra={(code) => {
                  const c = courses.find((x) => x.code === code);
                  const warn = status && c ? prereqWarningFor(c, status) : null;
                  const ipNote = !warn && status && c ? prereqIpNoteFor(c, status) : null;
                  return (
                    <>
                      {warn && <p className="warn">{warn}</p>}
                      {ipNote && <p className="muted small">{ipNote}</p>}
                      {status?.ineligible.has(code) && (
                        <p className="warn">SIS bu dersi şu an uygun görmüyor.</p>
                      )}
                      <DifficultyBadge difficulty={c?.difficulty} date={term?.difficultyInfo?.date} />
                      {c && (
                        <details className="cart-more">
                          <summary className="small">Ders ayrıntısı</summary>
                          <CourseDetailCard
                            course={c}
                            courses={courses}
                            electiveLists={term?.electiveLists}
                          />
                        </details>
                      )}
                    </>
                  );
                }}
              />
              <Glossary />
              <AssessmentCompare
                courses={store.cart.flatMap((i) => courses.filter((c) => c.code === i.courseCode))}
              />
              <PreferencesPanel
                prefs={store.prefs}
                onChange={store.setPrefs}
                onReset={() => {
                  const before = store.prefs;
                  store.setPrefs({
                    ...DEFAULT_PREFS,
                    anyFreeDay: false,
                    maxDailyHours: null,
                    maxConsecutive: null,
                    campusBuffer: false,
                    dayHours: [],
                    weights: {},
                    soft: {},
                  });
                  offerUndo('Tercihler varsayılana döndü.', () => store.setPrefs(before));
                }}
                defaultOpen={isWide()}
                weekendDays={termWeekendDays}
              />
              <Plans
                plans={store.savedPlans}
                canSave={store.cart.length > 0}
                onSave={store.savePlan}
                onCopy={store.copyPlan}
                onLoad={(name) => {
                  const before = { termId: store.termId, cart: store.cart, prefs: store.prefs };
                  offerUndo(`"${name}" yüklendi.`, () => store.replace(before));
                  store.loadPlan(name);
                }}
                onDelete={(name) => {
                  const plan = store.savedPlans.find((p) => p.name === name);
                  if (plan) offerUndo(`"${name}" silindi.`, () => store.restorePlan(plan));
                  store.deletePlan(name);
                }}
                onImport={(imported) => {
                  const before = store.savedPlans;
                  offerUndo(`${imported.length} plan dosyadan yüklendi.`, () => store.setPlans(before));
                  const names = new Set(imported.map((p) => p.name));
                  store.setPlans([...before.filter((p) => !names.has(p.name)), ...imported]);
                }}
              />
              {store.cart.length > 0 && (
                <div className="share-box">
                  <button type="button" className="secondary" onClick={share}>
                    {copied
                      ? 'Link kopyalandı'
                      : canNativeShare
                        ? 'Programı paylaş'
                        : 'Paylaşım linkini kopyala'}
                  </button>
                  <label className="check small">
                    <input
                      type="checkbox"
                      checked={sharePrefs}
                      onChange={(e) => setSharePrefs(e.target.checked)}
                    />
                    Tercihlerimi de ekle
                  </label>
                  {/* K-072: linkte ne var */}
                  <p className="muted small" data-testid="share-preview">
                    {`Linkte: ${store.cart.length} ders${sharePrefs ? ' ve tercihlerin' : ''}. Ders durumun ve planların gitmez.`}
                  </p>
                </div>
              )}
            </aside>

            <main className="main" id="program">
              {(termsError || termError) && <p className="note note-conflict">{termsError ?? termError}</p>}
              {updateReady && !regMode && (
                <p className="note" role="status">
                  Clashless'ın yeni sürümü hazır.{' '}
                  <button type="button" className="link" onClick={() => window.location.reload()}>
                    Yenile
                  </button>
                </p>
              )}
              {solver.error && (
                <p className="note note-conflict" role="alert">
                  {solver.error}
                </p>
              )}
              {(fromCache || termsFromCache) && term && (
                <p className="note" role="status">
                  İnternet yok ya da çok yavaş: bu cihazda kaydedilen ders verisi gösteriliyor (güncelleme:{' '}
                  {formatDate(term.updatedAt)}). Bağlantı gelince sayfayı yenile; yeni dönem ya da değişiklik
                  olabilir.
                </p>
              )}
              {loading && (
                <div className="skeleton-wrap" aria-busy="true" data-testid="skeleton">
                  <p className="muted">Ders saatleri yükleniyor…</p>
                  <div className="skeleton skeleton-line" aria-hidden="true" />
                  <div className="skeleton skeleton-line short" aria-hidden="true" />
                  <div className="skeleton skeleton-grid" aria-hidden="true" />
                </div>
              )}
              {solver.running && <p className="muted">Programlar hesaplanıyor…</p>}
              {/* G-114: sonuç değişince tek duyuru; ekran okuyucu için tek canlı bölge */}
              <p className="sr-only" role="status" data-testid="result-live">
                {solver.running
                  ? 'Programlar hesaplanıyor…'
                  : view && view.schedules.length > 0
                    ? `Sonuç: ${view.schedules.length} uygun program`
                    : solver.result && store.cart.length > 0
                      ? 'Bu derslerle çakışmasız program bulunamadı'
                      : ''}
              </p>
              {!loading && term && store.cart.length === 0 && (
                <div className="empty-main">
                  <p data-testid="empty-program">
                    Henüz ders yok, o yüzden program da yok.{' '}
                    <button
                      type="button"
                      className="link"
                      onClick={() => {
                        const box = document.querySelector<HTMLInputElement>('input[type="search"]');
                        box?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
                        box?.focus({ preventScroll: true });
                      }}
                    >
                      Ders ekle
                    </button>
                  </p>
                  {/* K-081: ilk kullanım — üç yol */}
                  <div className="chips start-paths" data-testid="start-paths">
                    <button type="button" className="chip" onClick={() => openStatus('textarea')}>
                      Ders durumumu yapıştır
                    </button>
                    {(term?.programs?.length ?? 0) > 0 && (
                      <button type="button" className="chip" onClick={() => openStatus('select')}>
                        Bölümümü seç
                      </button>
                    )}
                    <button
                      type="button"
                      className="chip"
                      onClick={() => {
                        const box = document.querySelector<HTMLInputElement>('input[type="search"]');
                        box?.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
                        box?.focus({ preventScroll: true });
                      }}
                    >
                      Sadece ders ara
                    </button>
                  </div>
                  <ol className="steps">
                    <li>
                      <b>Ders durumunu yapıştır</b> (isteğe bağlı): SIS → Mevcut Müfredat. Geçtiklerin
                      gizlenir, alttan derslerin eklenir.
                    </li>
                    <li>
                      <b>Önerilenleri ekle</b> ya da ders ara: kolay seçmeliler üstte.
                    </li>
                    <li>
                      <b>Tercihlerini seç</b>: boş gün, meşgul saatler, öğle arası. En iyi programlar burada
                      sıralanır.
                    </li>
                  </ol>
                  <WeeklyGrid options={[]} courses={[]} />
                </div>
              )}
              {compareOpen && favoriteSet.size >= 2 && (
                <Suspense fallback={<p className="muted">Yükleniyor…</p>}>
                  <Compare
                    schedules={allSchedules.filter((x) => favoriteSet.has(scheduleKey(x)))}
                    courses={courses}
                    onClose={() => setCompareOpen(false)}
                    onPick={(key) => {
                      const i = view?.schedules.findIndex((x) => scheduleKey(x) === key) ?? -1;
                      if (i >= 0) setIndex(i);
                      setCompareOpen(false);
                    }}
                  />
                </Suspense>
              )}
              <ExcludedBar
                items={excludedItems}
                onRestore={(code, id) => store.excludeSection(code, id)}
                onRestoreAll={() => store.setCart(store.cart.map((i) => ({ ...i, excludedSectionIds: [] })))}
              />
              {view && view.schedules.length > 0 && retakeFirstList.length > 0 && (
                <p className="note retake-first" role="note">
                  {retakeFirstList
                    .map(
                      (r) =>
                        `Kayıtta önce ${r.code} dersini al: her section'ı ${r.with.join(', ')} ile çakışabiliyor; yanlış section alınırsa alttan ders sığmaz.`,
                    )
                    .join(' ')}
                </p>
              )}
              {view && view.schedules.length > 0 && (
                <Results
                  onNotify={notify}
                  result={view}
                  sortKey={sortKey}
                  onSort={setSortKey}
                  favorites={favoriteSet}
                  onToggleFavorite={store.toggleFavorite}
                  onSaveAsPlan={(sch) => {
                    const taken = new Set(store.savedPlans.map((p) => p.name));
                    let n = 1;
                    while (taken.has(`Favori ${n}`)) n++;
                    store.saveSchedulePlan(`Favori ${n}`, sch.options);
                    notify(`"Favori ${n}" planı kaydedildi; section'ları sabit.`);
                  }}
                  favoritesOnly={favoritesOnly}
                  onFavoritesOnly={setFavoritesOnly}
                  onCompare={() => setCompareOpen(true)}
                  onRegistrationMode={() => setRegMode(true)}
                  registrationSets={registrationSets}
                  courses={courses}
                  index={index}
                  onIndex={setIndex}
                  termDates={
                    term?.startDate && term.endDate
                      ? { start: term.startDate, end: term.endDate, holidays: term.holidays }
                      : undefined
                  }
                  onExclude={(code, id) => {
                    offerUndo(`${id} dışarıda bırakıldı.`);
                    store.excludeSection(code, id);
                  }}
                  blocked={store.prefs.blocked}
                  warnFor={(code) => {
                    const c = courses.find((x) => x.code === code);
                    return status && c ? prereqWarningFor(c, status) : null;
                  }}
                  onPin={(code, id) => {
                    if (!store.cart.find((i) => i.courseCode === code)?.pinnedSectionIds?.includes(id)) {
                      offerUndo(`${id} sabitlendi.`);
                      store.pinSection(code, id);
                    }
                  }}
                  termLabel={term?.label}
                  onLock={store.lockSchedule}
                  onUnlock={() => shown && store.unlockCourses(shown.options.map((o) => o.courseCode))}
                  locked={locked}
                />
              )}
              {markedCodes.length > 0 && addDropPending && (
                <p className="note" data-testid="add-drop-mode">
                  {`SIS'te ${markedCodes.length} dersi kayıtlı işaretledin. Ekle-bırakta bunları sabitleyip yalnız yeni derslere program arayabilirsin. `}
                  <button type="button" className="link" onClick={startAddDrop}>
                    Ekle-bırak modunu aç
                  </button>
                </p>
              )}
              {solver.result && solver.result.schedules.length > 0 && <InstallHint />}
              {solver.result?.timedOut && solver.result.schedules.length === 0 && (
                <p className="note" role="status">
                  Arama süresi doldu, bu sepetle henüz program bulunamadı. Birkaç section sabitle, ders
                  sayısını azalt ya da tercihleri sıkılaştırıp tekrar dene.{' '}
                  {!longSearch && (
                    <button type="button" className="link" onClick={() => setLongSearch(true)}>
                      Daha uzun ara
                    </button>
                  )}
                </p>
              )}
              {solver.diagnosis && (
                <DiagnosisPanel
                  diagnosis={solver.diagnosis}
                  maxConflictHours={store.prefs.maxConflictHours}
                  onAllowConflicts={(h) => store.setPrefs({ maxConflictHours: h })}
                  onChangePrefs={store.setPrefs}
                  onDropAndChange={(code, change) => {
                    const before = { termId: store.termId, cart: store.cart, prefs: store.prefs };
                    offerUndo(`${code} bırakıldı, tercih değişti.`, () => store.replace(before));
                    store.removeCourse(code);
                    store.setPrefs(change);
                  }}
                />
              )}
            </main>
          </div>
        </>
      )}

      {term && (
        <MobileNav
          cartCount={store.cart.length}
          programCount={store.cart.length && solver.result ? solver.result.schedules.length : null}
          running={solver.running}
          onGo={goTo}
        />
      )}
      {regMode && shown && view && (
        <Suspense fallback={<p className="muted">Yükleniyor…</p>}>
          <RegistrationMode
            schedule={shown}
            schedules={allSchedules}
            termId={term?.id ?? ''}
            retakes={registrationSets.retakes}
            electives={registrationSets.electives}
            courses={courses}
            termLabel={term?.label ?? ''}
            shareUrl={`${window.location.origin}${window.location.pathname}${HASH_PREFIX}${encodeState(lockedShareState(store, shown.options))}`}
            onClose={(summary) => {
              setRegMode(false);
              if (summary) setNotice(summary);
            }}
            onSectionFull={excludeRegistrationSection}
            undoLabel={undo?.label}
            onUndo={undo ? restoreUndo : undefined}
            checks={regChecks}
          />
        </Suspense>
      )}
      <footer className="foot">
        <p>Resmi değildir. Ders saatlerini kayıttan önce SIS&apos;ten doğrulayın.</p>
        <p className="muted small">
          Clashless parola istemez, SIS&apos;e bağlanmaz ve senin yerine kayıt yapmaz.
        </p>
        {term && <p>Veri güncellemesi: {formatDate(term.updatedAt)}</p>}
        {term && daysAgo(term.updatedAt) !== null && (
          <p className="muted small" data-testid="data-age">
            {daysAgoText(daysAgo(term.updatedAt)!)}
          </p>
        )}
        <p>
          <button type="button" className="link" onClick={() => void refreshData()}>
            Veriyi yenile
          </button>
        </p>
        <p className="muted small" data-testid="build-info">{`Sürüm ${BUILD_ID} · ${BUILD_DATE}`}</p>
        <p>
          <a href="/yer-imi.html">Bölümünün dersleri eksik mi? Ekle</a>
        </p>
        {courses.length > 0 && (
          <details className="small">
            <summary>Hangi bölümlerin verisi var?</summary>
            <p data-testid="dept-coverage">
              {departmentCoverage(courses)
                .map((d) => `${d.dept} (${d.count})`)
                .join(', ')}
            </p>
          </details>
        )}
        <p>
          <a href="/zorluk.html">Zorluk puanları nasıl hesaplanıyor?</a>
        </p>
        <p>
          <a href="/gizlilik.html">Gizlilik</a>
        </p>
        <p>
          <a href="/sss.html">Sık sorulanlar</a>
        </p>
        <p>
          <a href="/veri-etigi.html">Veri etiği</a>
        </p>
        <DeviceData
          planCount={store.savedPlans.length}
          favoriteCount={store.favorites.length}
          rememberedStatus={store.rememberStatus && Boolean(store.curriculumText)}
          onClearPlans={() => {
            const before = store.savedPlans;
            offerUndo('Kayıtlı planlar silindi.', () => before.forEach((p) => store.restorePlan(p)));
            before.forEach((p) => store.deletePlan(p.name));
          }}
          onClearFavorites={() => {
            const before = store.favorites;
            offerUndo('Favoriler silindi.', () => store.setFavorites(before));
            store.setFavorites([]);
          }}
          onClearStatus={store.clearStatus}
          onClearAll={() => {
            // Dönem kişisel veri değil: sayfa dönemsiz kalmasın.
            const termId = store.termId;
            store.reset();
            Object.keys(localStorage)
              .filter((k) => k.startsWith('clashless:izler:') || k === 'clashless:mesgul-sablon')
              .forEach((k) => localStorage.removeItem(k));
            if (termId) store.setTerm(termId);
            setUndo(null);
          }}
        />
      </footer>
      {!regMode && (
        <Toast
          message={
            undo
              ? { text: undo.label, action: { label: 'Geri al', run: restoreUndo } }
              : flash
                ? { text: flash }
                : null
          }
        />
      )}
    </div>
  );
}
