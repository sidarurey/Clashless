import { track } from '@vercel/analytics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTerm } from './data/useTerm.ts';
import { useTerms } from './data/useTerms.ts';
import type { SolveRequest } from './solver/solve.ts';
import { useSolver } from './solver/useSolver.ts';
import { useStore } from './state/store.ts';
import { decodeState, encodeState } from './state/urlState.ts';
import { parseCurriculum } from './student/parseCurriculum.ts';
import { buildStatus, prereqWarningFor } from './student/status.ts';
import { Cart } from './ui/Cart.tsx';
import { DifficultyBadge } from './ui/DifficultyBadge.tsx';
import { CourseSearch } from './ui/CourseSearch.tsx';
import { DiagnosisPanel } from './ui/Diagnosis.tsx';
import { MyStatus } from './ui/MyStatus.tsx';
import { Plans } from './ui/Plans.tsx';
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
  const { terms, error: termsError, fromCache: termsFromCache } = useTerms();
  const [initialLink] = useState(readPendingLink);
  const pending = useRef<PendingLink | null>(initialLink === 'invalid' ? null : initialLink);
  const [notice, setNotice] = useState<string | null>(
    initialLink === 'invalid' ? 'Paylaşım linki okunamadı; bozuk ya da eksik kopyalanmış olabilir.' : null,
  );
  const [index, setIndex] = useState(0);
  const [copied, setCopied] = useState(false);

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
      store.replace(r.state);
      if (r.unknownCourses.length)
        setNotice(`${r.unknownCourses.length} ders bu dönemde bulunamadı: ${r.unknownCourses.join(', ')}`);
    }
    pending.current = null;
    clearHash();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term, linkTick]);

  const courses = useMemo(() => term?.courses ?? [], [term]);
  const req: SolveRequest | null = useMemo(
    () => (term && store.cart.length ? { courses, cart: store.cart, prefs: store.prefs } : null),
    [term, courses, store.cart, store.prefs],
  );
  const solver = useSolver(req);
  useEffect(() => setIndex(0), [solver.result]);

  // Çerezsiz kullanım sayacı: aynı sepet için bir kez; ders kodu ya da kişisel veri gönderilmez.
  const tracked = useRef('');
  useEffect(() => {
    if (!solver.result?.schedules.length) return;
    const key = store.cart.map((c) => c.courseCode).join('|');
    if (tracked.current === key) return;
    tracked.current = key;
    track('program_olusturuldu', { dersSayisi: store.cart.length });
  }, [solver.result, store.cart]);

  const shown = solver.result?.schedules[Math.min(index, (solver.result?.schedules.length ?? 1) - 1)];
  const inCart = useMemo(() => new Set(store.cart.map((c) => c.courseCode)), [store.cart]);

  // Öğrenci durumu (yalnızca tarayıcıda): geçilenleri gizle, durum etiketleri ve uyarılar.
  const status = useMemo(
    () => (store.curriculumText ? buildStatus(parseCurriculum(store.curriculumText)) : null),
    [store.curriculumText],
  );
  // Kalınan (F) ve bu dönem açılan dersler: dönem ya da ders durumu değişince sepette zorunlu olsun.
  useEffect(() => {
    if (!term || !status) return;
    const offered = new Set(term.courses.map((c) => c.code));
    for (const [code, st] of status.states) {
      if (st !== 'failed' || !offered.has(code)) continue;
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
    const hidden = new Set<string>();
    const badges = new Map<string, string[]>();
    for (const c of courses) {
      const list: string[] = [];
      const st = status?.states.get(c.code);
      if (st === 'passed-locked' || st === 'in-progress') hidden.add(c.code);
      if (st === 'passed-retakeable') list.push('Tekrar alınabilir');
      if (st === 'failed') list.push('Alttan');
      if (status?.ineligible.has(c.code)) list.push('SIS: uygun değil');
      if (status && prereqWarningFor(c, status)) list.push('Ön koşul eksik');
      if (c.difficulty) list.push(`Zorluk ${c.difficulty.overall}`);
      if (list.length) badges.set(c.code, list);
    }
    return { hidden, badges };
  }, [courses, status]);

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}${HASH_PREFIX}${encodeState(store)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Bu linki kopyala:', url);
    }
  };

  return (
    <div className="app">
      <header className="top">
        <h1 className="brand">Clashless</h1>
        <p className="tagline">Bilgi'nin dersleri, senin programın.</p>
        {terms.length > 0 && <TermSelect terms={terms} value={store.termId} onChange={store.setTerm} />}
      </header>

      <div className="layout">
        <aside className="side">
          {notice && (
            <p className="note" role="status">
              {notice}
            </p>
          )}
          {term && (
            <MyStatus
              term={term}
              text={store.curriculumText}
              remember={store.rememberStatus}
              inCart={inCart}
              onLoad={store.setCurriculum}
              onClear={store.clearStatus}
              onAdd={store.addCourse}
              warnFor={(code) => {
                const c = courses.find((x) => x.code === code);
                return status && c ? prereqWarningFor(c, status) : null;
              }}
            />
          )}
          <CourseSearch
            courses={courses}
            inCart={inCart}
            onAdd={(code) => store.addCourse(code)}
            hidden={hidden}
            badges={badges}
          />
          <Cart
            items={store.cart}
            courses={courses}
            chosen={shown?.options ?? []}
            onRemove={store.removeCourse}
            onToggleRequired={store.toggleRequired}
            onCrossLab={store.setAllowCrossLab}
            onPin={store.pinSection}
            onExclude={store.excludeSection}
            extra={(code) => {
              const c = courses.find((x) => x.code === code);
              const warn = status && c ? prereqWarningFor(c, status) : null;
              return (
                <>
                  {warn && <p className="warn">{warn}</p>}
                  {status?.ineligible.has(code) && <p className="warn">SIS bu dersi şu an uygun görmüyor.</p>}
                  <DifficultyBadge difficulty={c?.difficulty} />
                </>
              );
            }}
          />
          <PreferencesPanel prefs={store.prefs} onChange={store.setPrefs} />
          <Plans
            plans={store.savedPlans}
            canSave={store.cart.length > 0}
            onSave={store.savePlan}
            onLoad={store.loadPlan}
            onDelete={store.deletePlan}
          />
          {store.cart.length > 0 && (
            <button type="button" className="secondary" onClick={share}>
              {copied ? 'Link kopyalandı' : 'Paylaşım linkini kopyala'}
            </button>
          )}
        </aside>

        <main className="main">
          {(termsError || termError) && <p className="note note-conflict">{termsError ?? termError}</p>}
          {(fromCache || termsFromCache) && term && (
            <p className="note" role="status">
              İnternet yok ya da çok yavaş: bu cihazda kaydedilen ders verisi gösteriliyor (güncelleme:{' '}
              {formatDate(term.updatedAt)}). Bağlantı gelince sayfayı yenile; yeni dönem ya da değişiklik
              olabilir.
            </p>
          )}
          {loading && <p className="muted">Ders saatleri yükleniyor…</p>}
          {solver.running && (
            <p className="muted" role="status">
              Programlar hesaplanıyor…
            </p>
          )}
          {!loading && term && store.cart.length === 0 && (
            <div className="empty-main">
              <ol className="steps">
                <li>
                  <b>Ders durumunu yapıştır</b> (isteğe bağlı): SIS → Mevcut Müfredat. Geçtiklerin gizlenir,
                  alttan derslerin eklenir.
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
          {solver.result && solver.result.schedules.length > 0 && (
            <Results
              result={solver.result}
              courses={courses}
              index={index}
              onIndex={setIndex}
              termDates={
                term?.startDate && term.endDate ? { start: term.startDate, end: term.endDate } : undefined
              }
              onExclude={store.excludeSection}
              termLabel={term?.label}
              excluded={store.cart.flatMap((c) =>
                (c.excludedSectionIds ?? []).map((sectionId) => ({ courseCode: c.courseCode, sectionId })),
              )}
              onUnexclude={store.excludeSection}
            />
          )}
          {solver.result?.timedOut && solver.result.schedules.length === 0 && (
            <p className="note" role="status">
              Arama süresi doldu, bu sepetle henüz program bulunamadı. Birkaç section sabitle, ders sayısını
              azalt ya da tercihleri sıkılaştırıp tekrar dene.
            </p>
          )}
          {solver.diagnosis && (
            <DiagnosisPanel
              diagnosis={solver.diagnosis}
              maxConflictHours={store.prefs.maxConflictHours}
              onAllowConflicts={(h) => store.setPrefs({ maxConflictHours: h })}
              onChangePrefs={store.setPrefs}
            />
          )}
        </main>
      </div>

      <footer className="foot">
        <p>Resmi değildir. Ders saatlerini kayıttan önce SIS&apos;ten doğrulayın.</p>
        {term && <p>Veri güncellemesi: {formatDate(term.updatedAt)}</p>}
        <p>
          <a href="/yer-imi.html">Bölümünün dersleri eksik mi? Ekle</a>
        </p>
        <p>
          <a href="/zorluk.html">Zorluk puanları nasıl hesaplanıyor?</a>
        </p>
      </footer>
    </div>
  );
}
