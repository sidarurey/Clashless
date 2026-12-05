# Clashless — Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Amaç:** Bilgi öğrencilerinin en iyi ders programını en rahat, en kolay ve en hızlı şekilde kurmasını sağlayan statik web sitesi: doğru dersler, kolay/zor dengesi, sığan section'lar (çakışma kontrolü dahil), rahat bir hafta.

**Mimari:** Veri, ECTS ders programı sayfalarından insan tetiklemeli bir bookmarklet ile ders başına JSON olarak alınır; Node scripti bunları dönem dosyasında (`public/data/<termId>.json`) birleştirir. Tarayıcıda saf TypeScript çözücü (bit maskeli geri izleme) Web Worker içinde çalışır; React arayüzü sepeti, tercihleri, uyarıları ve SIS benzeri haftalık tabloyu gösterir. Sunucu yok.

**Teknoloji:** Vite 6 + React 18 + TypeScript (strict), Tailwind CSS 3, zod, zustand, Vitest + @testing-library/react + jsdom, Playwright, esbuild (bookmarklet), tsx (Node scriptleri), ESLint + Prettier, GitHub Actions, Vercel + @vercel/analytics.

**Spec:** `docs/superpowers/specs/2026-12-04-cakismasin-design.md`

## Durum (4 Aralık 2026)

- ✅ Task 1–10 tamamlandı (iskelet, şema, ECTS ayrıştırıcı, bookmarklet + birleştirme, maskeler, çözücü, açıklama/uyarılar, durum + worker + paylaşım linki, arayüz).
- ✅ Task 10a–10d tamamlandı (ders detayı, zorluk puanları + ölçek, SIS müfredat ayrıştırıcı + not kuralları, seçmeli listeleri + "Ders durumum" paneli). Gerçek SIS biçimi doğrulandı (8 dönem başlığı, 50 satır, satır başına 7 hücre). 198 test geçiyor.
- ✅ Faz 1 bağımsız incelemesi yapıldı, 6 önemli bulgu düzeltildi (ayrıntı: spec §12).
- ✅ Faz 2 bağımsız incelemesi: 8 önemli + 12 küçük bulgunun tamamı düzeltildi (paylaşım linki, worker hatası/iptali, bırakma önerileri, truncated, ön koşul ifadeleri, seçmeli liste korumaları, dönem tahmini, erişilebilirlik, gizlilik).
- ✅ Task 12 (kısmen): uçtan uca testler, çerezsiz sayaç, CI e2e, gönüllü sayfası. GitHub reposu açıldı (şimdilik private). CI'da yakalanan temiz-klon derleme hatası düzeltildi.
- ✅ Öğretim üyesi geri bildirimi uygulandı (spec §14): section türü, ön koşullar veri hazırlanırken, zorluk kaynağı veride ve sitede (/zorluk.html), öğrenci puanlama ilkeleri.
- ✅ Yeni özellikler: takvime aktar (.ics), "bu section dolarsa", meşgul saatler / öğle arası / az gün, danışman metni, PNG, internetsiz çalışma (PWA).
- ⏳ Sırada: faz 3 bağımsız incelemesi, 11 (gerçek veri — Bahar ECTS'de yayınlanınca), Vercel yayını, son tüm-proje incelemesi.
- Terim: arayüzde "şube" yerine "section".

## Global Constraints

- Arayüz dili Türkçe.
- Her sayfada görünür not: **"Resmi değildir. Ders saatlerini kayıttan önce SIS'ten doğrulayın."** ve veri dosyasının `updatedAt` tarihi ("Veri güncellemesi: 4 Aralık 2026").
- Üniversite logosu kullanılmaz; site adı "Clashless".
- ECTS'e otomatik/bot isteği atan hiçbir kod yazılmaz (`robots.txt`: `Disallow: /Course/`). Veri yalnızca kullanıcının açtığı sayfadan, bookmarklet ile alınır.
- Kişisel veri toplanmaz; analitik yalnızca `@vercel/analytics` (çerezsiz).
- Gün indeksi: 0 = Pazartesi … 6 = Pazar. Saat: blok başlangıç saati, tam sayı 9–22 (`9` = 09:00–09:50).
- Lab/PS şubesi yalnızca kendi teori şubesiyle eşleşir (`02/0201` → `02`), ders bazında `allowCrossLab` açılmadıkça.
- Varsayılan `maxConflictHours = 0`.
- Sonuç listesi en fazla 200 program.
- Hedef: kullanılabilir v1 10 Ocak 2027'de yayında (kayıt 18–22 Ocak 2027).

## Review Focus

1. **Saatsiz ("Online") şube** — çözücüde hiçbir saatle çakışmaz, tabloda ayrı "Online" satırında görünür; seçimi engellemez. → Task 3 ve Task 5 testleri.
2. **Lab'ı olmayan teori şubesi, aynı dersin diğer şubesinin lab'ı varken** (örn. `01` lablı, `03` labsız) — `03` tek başına geçerli seçenek olmalı. → Task 5 testi.
3. **Çok büyük sepet (8+ ders, her biri 3+ şube)** — arayüz donmamalı; çözücü 200 sonuçta durur ve 2 sn içinde biter. → Task 6 performans testi, Task 8 Worker.
4. **Boş sepet / tek ders / tüm derslerin zorunlu olup imkânsız olması** — çökme yok; boş sepette yönlendirme metni, imkânsızda `diagnose` açıklaması. → Task 7 ve Task 10 testleri.
5. **Bozuk/eski URL paylaşım linki** (artık olmayan ders kodu ya da dönem) — sessizce bilinmeyenleri atlar, kullanıcıya "N ders bu dönemde bulunamadı" der. → Task 8 testi.

---

### Task 1: Proje iskeleti, kalite araçları, CI

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.js`, `index.html`, `src/main.tsx`, `src/App.tsx`, `src/index.css`, `.eslintrc.cjs`, `.prettierrc`, `.gitignore`, `.github/workflows/ci.yml`, `README.md`, `LICENSE` (MIT)
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: `npm run dev | build | test | lint | e2e` scriptleri; `App` bileşeni.

- [ ] **Step 1:** `git init`, Vite React-TS şablonunu oluştur, bağımlılıkları kur (Teknoloji satırındaki paketler), Tailwind'i bağla, Vitest'i jsdom ortamıyla `vite.config.ts` içinde ayarla.
- [ ] **Step 2: Failing test** — `src/App.test.tsx`:
  ```tsx
  it('başlığı ve resmi-değil notunu gösterir', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Clashless' })).toBeInTheDocument();
    expect(screen.getByText(/Resmi değildir/)).toBeInTheDocument();
  });
  ```
- [ ] **Step 3:** `npm test` → FAIL.
- [ ] **Step 4:** `App` içinde başlık + footer notunu yaz.
- [ ] **Step 5:** `npm test && npm run lint && npm run build` → hepsi başarılı.
- [ ] **Step 6:** `ci.yml`: push/PR'da `npm ci`, `lint`, `test`, `build` (Node 22).
- [ ] **Step 7:** README iskeleti (problem hikâyesi, "Resmi değildir", veri etiği notu, yerel çalıştırma). Commit: `chore: proje iskeleti, test ve CI`.

---

### Task 2: Veri modeli ve şema

**Files:**
- Create: `src/data/schema.ts`
- Test: `src/data/schema.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export type Day = 0|1|2|3|4|5|6;
  export interface Session { day: Day; hours: number[]; room: string; instructors: string[] }
  export interface Section {
    id: string;            // "CMPE 351.02/0201"
    code: string;          // "02/0201"
    parent: string | null; // "02" (lab/PS) | null (teori)
    sessions: Session[];   // boş dizi = online/saatsiz
    online: boolean;
  }
  export interface Course { code: string; name: string; sourceUrl: string; prereqText?: string; restrictionText?: string; sections: Section[] }
  export interface Term { id: string; label: string; updatedAt: string; courses: Course[] } // id "2026-1", label "2026-2027 Güz"
  export const termSchema: z.ZodType<Term>;
  export function parseTerm(json: unknown): Term; // geçersizse açıklayıcı Error fırlatır
  ```

- [ ] **Step 1: Failing tests:** geçerli küçük bir `Term` nesnesi `parseTerm`'den aynen döner; `hours: [8]` (9'dan küçük) → hata; `day: 7` → hata; lab şubesinin `parent`'ı derste yoksa (`02/0201` ama `02` yok) → hata mesajı `"CMPE 351: 02/0201 şubesinin teori şubesi 02 bulunamadı"`.
- [ ] **Step 2:** Çalıştır → FAIL.
- [ ] **Step 3:** zod şeması + `superRefine` ile parent kontrolü.
- [ ] **Step 4:** Çalıştır → PASS. Commit: `feat: dönem veri şeması`.

---

### Task 3: ECTS sayfası ayrıştırıcı

**Files:**
- Create: `src/ingest/parseEctsSchedule.ts`
- Create: `tests/fixtures/ects-cmpe351-2026-1.html` (gerçek sayfa), `tests/fixtures/ects-synthetic.html` (elle)
- Test: `src/ingest/parseEctsSchedule.test.ts`

**Interfaces:**
- Consumes: `Course`, `Section`, `Session`, `Day` (Task 2).
- Produces: `export function parseEctsSchedule(doc: Document, url: string): Course`

Gözlenen işaretleme (4 Aralık 2026): ders kodu/adı `h1.panel-title` içindeki iki `<a>` (`CMPE 351` | `Veritabanı Sistemleri`); akademik yıl `h3` "Akademik Yıl : 2026-2027"; "Kısıt :" ve "Özel Koşul :" metinlerinin yanındaki `<label>`; program tablosu `table.table-bordered`, ilk satır `Saat, Pazartesi … Pazar`; sonraki satırlarda ilk hücre `"09:00"`…`"22:00"` veya `"Online"`; gün hücreleri `td[colspan]` içinde sıfır veya daha fazla `div.panel`; her panel: `<b>CMPE 351.02</b>`, ardından derslik metin düğümü (`S-E1 305`), ardından bir veya daha fazla `<span>` hoca adı. `colspan` > 1 olabilir, sütun indeksini colspan'leri toplayarak hesapla.

- [ ] **Step 1: Fixture'ları hazırla.** Gerçek: tarayıcı panelinde `https://ects.bilgi.edu.tr/Course/Schedule?catalog_courseId=27656325` açıkken `document.documentElement.outerHTML` alınıp dosyaya kaydedilir (tek sayfa, insan gezinmesi). Sentetik: aynı işaretlemeyle; bir hücrede iki panel, iki `<span>` hocalı bir panel, "Online" satırında bir panel (`CMPE 999.01`), `colspan="2"` olan bir hücre.
- [ ] **Step 2: Failing tests** (gerçek fixture):
  ```ts
  const c = parseEctsSchedule(doc, url);
  expect(c.code).toBe('CMPE 351'); expect(c.name).toBe('Veritabanı Sistemleri');
  expect(c.prereqText).toBe('CMPE 101');
  expect(c.sections.map(s => s.code).sort()).toEqual(['01','01/0101','01/0102','02','02/0201']);
  expect(sec('02').sessions).toEqual([{ day: 4, hours: [9,10,11], room: 'S-E1 305', instructors: ['Mehmet Ali Bayram'] }]);
  expect(sec('02/0201')).toMatchObject({ parent: '02', sessions: [{ day: 2, hours: [11,12], room: 'S-E3 306' }] });
  expect(sec('01')).toMatchObject({ parent: null, sessions: [{ day: 4, hours: [14,15,16], room: 'S-ÇSM 201' }] });
  expect(sec('01/0101').sessions[0]).toMatchObject({ day: 3, hours: [12,13] });
  expect(sec('01/0102').sessions[0]).toMatchObject({ day: 0, hours: [16,17] });
  ```
  Sentetik fixture: iki panelli hücre iki ayrı şubeye gider; iki hocalı panel `instructors.length === 2`; Online paneli `online: true, sessions: []`; colspan sonrası gün indeksi doğru.
- [ ] **Step 3:** Çalıştır → FAIL.
- [ ] **Step 4:** Uygula: panelleri (şube, gün, saat, derslik, hocalar) olarak topla; aynı şube+gün+derslik için saatleri sıralı birleştir; `parent` = `/` öncesi kısım (varsa). Ayrıştırılamayan panel → `console.warn` + atla (çökme yok).
- [ ] **Step 5:** Çalıştır → PASS. Commit: `feat: ECTS ders programı ayrıştırıcı`.

---

### Task 4: Bookmarklet ve dönem birleştirme scripti

**Files:**
- Create: `tools/bookmarklet/entry.ts`, `tools/bookmarklet/build.ts`, `tools/merge-term.ts`, `docs/veri-guncelleme.md`
- Create: `data-raw/2026-1/.gitkeep`
- Test: `tools/merge-term.test.ts`

**Interfaces:**
- Consumes: `parseEctsSchedule` (Task 3), `parseTerm`, `Term`, `Course` (Task 2).
- Produces: `npm run bookmarklet` → `dist-tools/bookmarklet.txt` (`javascript:` URL); `npm run merge -- --term 2026-1 --label "2026-2027 Güz"` → `public/data/2026-1.json` + `public/data/terms.json` (`{ id, label, updatedAt }[]`); `export function mergeCourses(courses: Course[], meta: {id,label,updatedAt}): Term`.

- [ ] **Step 1: Failing tests:** aynı ders kodu iki kez gelirse sonraki kazanır ve uyarı listesine eklenir; çıktı `parseTerm`'den geçer; dersler koda göre sıralı; geçersiz bir ders (parent'sız lab) birleştirmeyi `Error` ile durdurur ve hata mesajında ders kodu geçer.
- [ ] **Step 2:** Çalıştır → FAIL.
- [ ] **Step 3:** `mergeCourses` + CLI (`data-raw/<term>/*.json` okur).
- [ ] **Step 4:** Bookmarklet: `parseEctsSchedule(document, location.href)` sonucunu `<KOD>.json` olarak indirir (Blob + `<a download>`), sayfa ECTS ders programı değilse `alert('Bu bir ECTS ders programı sayfası değil')`. esbuild ile IIFE, minify.
- [ ] **Step 5:** Çalıştır → PASS; `npm run bookmarklet` çıktısı `javascript:` ile başlar.
- [ ] **Step 6:** `docs/veri-guncelleme.md`: yer imini kurma, ders sayfalarını açıp tıklama, dosyaları `data-raw/<term>/`'a koyma, `npm run merge`. Commit: `feat: bookmarklet ve dönem birleştirme`.

---

### Task 5: Zaman maskeleri ve ders seçenekleri

**Files:**
- Create: `src/solver/masks.ts`, `src/solver/options.ts`
- Test: `src/solver/masks.test.ts`, `src/solver/options.test.ts`

**Interfaces:**
- Consumes: `Course`, `Section`, `Session` (Task 2).
- Produces:
  ```ts
  export type WeekMask = Uint16Array; // length 7, bit (h-9) = o saat dolu
  export function sessionsToMask(sessions: Session[]): WeekMask;
  export function orMask(a: WeekMask, b: WeekMask): WeekMask;
  export function overlapSlots(a: WeekMask, b: WeekMask): { day: Day; hour: number }[];
  export function overlapCount(a: WeekMask, b: WeekMask): number;
  export interface CourseOption { courseCode: string; sectionIds: string[]; mask: WeekMask; crossLab: boolean }
  export function buildOptions(course: Course, opts?: { allowCrossLab?: boolean }): CourseOption[];
  ```

- [ ] **Step 1: Failing tests:**
  - `overlapSlots` Cuma 9–11 ile Cuma 11–12 → `[{ day: 4, hour: 11 }]`.
  - CMPE 351 fixture verisiyle `buildOptions` → 3 seçenek: `[01,01/0101]`, `[01,01/0102]`, `[02,02/0201]`; `allowCrossLab: true` → 6 seçenek, çapraz olanlarda `crossLab: true`.
  - Labsız teori şubesi (`03`) aynı dersin lablı şubeleri varken → `[03]` tek başına seçenek (Review Focus 2).
  - Online şube → maske tamamen 0 (Review Focus 1).
- [ ] **Step 2:** Çalıştır → FAIL.
- [ ] **Step 3:** Uygula. Bir teori şubesinin tüm alt şubeleri tek grup sayılır (veri lab/PS ayrımı vermiyor; ileride ayrım gerekirse `buildOptions` genişletilir).
- [ ] **Step 4:** Çalıştır → PASS. Commit: `feat: zaman maskeleri ve ders seçenekleri`.

---

### Task 6: Program çözücü

**Files:**
- Create: `src/solver/solve.ts`, `src/solver/score.ts`
- Test: `src/solver/solve.test.ts`, `src/solver/score.test.ts`

**Interfaces:**
- Consumes: `buildOptions`, `CourseOption`, mask fonksiyonları (Task 5).
- Produces:
  ```ts
  export interface CartItem { courseCode: string; required: boolean; allowCrossLab: boolean; pinnedSectionIds?: string[]; excludedSectionIds?: string[] }
  export interface Preferences { freeDays: Day[]; earliestHour: number | null; minimizeGaps: boolean; maxConflictHours: number }
  export interface Schedule { options: CourseOption[]; droppedCourses: string[]; conflictSlots: { day: Day; hour: number; courses: string[] }[]; score: number }
  export interface SolveRequest { courses: Course[]; cart: CartItem[]; prefs: Preferences; limit?: number /* default 200 */ }
  export interface SolveResult { schedules: Schedule[]; truncated: boolean; elapsedMs: number }
  export function solve(req: SolveRequest): SolveResult;
  export function scoreSchedule(mask: WeekMask, prefs: Preferences): number; // küçük = iyi
  ```

Çözücü kuralları: dersleri seçenek sayısına göre artan sırala; geri izleme; her adımda toplam çakışma saati `maxConflictHours`'u aşarsa buda; `freeDays` gününe ders düşerse veya `earliestHour`'dan önce ders varsa buda. `droppedCourses` yalnızca isteğe bağlı dersler için ve yalnızca tam sepetle sonuç yoksa doldurulur: en az sayıda isteğe bağlı ders bırakılan kombinasyonlar döner. Puan = boşluk saatleri × 3 (minimizeGaps ise) + kampüs günü sayısı × 2 + çakışma saati × 10. En iyi `limit` sonuç tutulur; `limit`'e ulaşıp arama kesilirse `truncated: true`.

- [ ] **Step 1: Failing tests:**
  - Senin Güz 2026 dersleri (EEEN 103.01+0101, CMPE 331.01+0101, CMPE 321.01+0102, CMPE 411.01+0101, CMPE 351.02+0201, BUS 211.02+0201, CMPE 301.01) tek şubeli test verisiyle, `maxConflictHours: 0` → 0 program; `maxConflictHours: 4` → 1 program ve `conflictSlots` tam olarak: Salı 10 (EEEN 103, CMPE 331), Salı 16 (EEEN 103, CMPE 321), Çarşamba 11 (CMPE 411, CMPE 351), Cuma 16 (CMPE 411, BUS 211).
  - `freeDays: [4]` ile Cuma'ya ders düşen hiçbir program dönmez.
  - `earliestHour: 10` → 9'da dersi olan program yok.
  - İsteğe bağlı bir ders imkânsızlığa yol açıyorsa sonuçlarda `droppedCourses` o dersi içerir; zorunlu ders asla bırakılmaz.
  - `pinnedSectionIds` dışında şube kullanılmaz; `excludedSectionIds` asla kullanılmaz.
  - `scoreSchedule`: Pazartesi 9 ve 13 dolu, `minimizeGaps` açık → boşluk 3 saat → 3×3 + 1×2 = 11.
  - Performans (Review Focus 3): 8 ders × 4 şube × 2 lab rastgele verisinde `elapsedMs < 2000` ve `schedules.length <= 200`.
- [ ] **Step 2:** Çalıştır → FAIL.
- [ ] **Step 3:** Uygula.
- [ ] **Step 4:** Çalıştır → PASS. Commit: `feat: geri izlemeli program çözücü`.

---

### Task 7: "Neden olmuyor" açıklaması ve seçmeden önce uyarı

**Files:**
- Create: `src/solver/diagnose.ts`, `src/solver/warnings.ts`
- Test: `src/solver/diagnose.test.ts`, `src/solver/warnings.test.ts`

**Interfaces:**
- Consumes: `SolveRequest`, `solve`, `buildOptions`, mask fonksiyonları.
- Produces:
  ```ts
  export interface Diagnosis {
    blockingPairs: { a: string; b: string; slots: { day: Day; hour: number }[] }[]; // her seçenek kombinasyonunda çakışan ders çiftleri
    dropSuggestions: { courseCode: string; resultingCount: number }[];             // azalan resultingCount
  }
  export function diagnose(req: SolveRequest): Diagnosis;
  export interface SectionWarning { courseCode: string; sectionId: string; slots: { day: Day; hour: number }[] }
  export function warningsForSection(section: Section, chosen: CourseOption[]): SectionWarning[];
  ```

- [ ] **Step 1: Failing tests:**
  - İki tek şubeli ders Salı 10'da çakışıyor → `blockingPairs` tek eleman, `slots: [{day:1,hour:10}]`; `dropSuggestions` iki ders için `resultingCount: 1`.
  - Zorunlu dersler `dropSuggestions`'da yer almaz.
  - Boş sepet → `{ blockingPairs: [], dropSuggestions: [] }` (Review Focus 4).
  - `warningsForSection(CMPE 321.01 Salı 14–16, [EEEN 103.01/0101 Salı 16–17])` → `[{ courseCode: 'EEEN 103', slots: [{ day: 1, hour: 16 }] }]`.
- [ ] **Step 2:** FAIL → **Step 3:** uygula (`dropSuggestions`: her isteğe bağlı dersi çıkarıp `solve` ile `limit: 50` say) → **Step 4:** PASS. Commit: `feat: çakışma açıklaması ve ön uyarılar`.

---

### Task 8: Durum, Worker, paylaşım linki

**Files:**
- Create: `src/state/store.ts`, `src/state/urlState.ts`, `src/solver/worker.ts`, `src/solver/useSolver.ts`, `src/data/useTerm.ts`
- Test: `src/state/urlState.test.ts`, `src/state/store.test.ts`

**Interfaces:**
- Consumes: `CartItem`, `Preferences`, `solve`, `diagnose`, `parseTerm`.
- Produces:
  ```ts
  // store (zustand, localStorage'a 'clashless:v1' anahtarıyla persist; erişim try/catch)
  termId: string; cart: CartItem[]; prefs: Preferences;
  addCourse(code), removeCourse(code), toggleRequired(code), setAllowCrossLab(code, v), pinSection(code, id), excludeSection(code, id), setPrefs(p)
  export function encodeState(s: { termId: string; cart: CartItem[]; prefs: Preferences }): string; // URL hash için kısa base64url
  export function decodeState(hash: string, knownCodes: Set<string>): { state; unknownCourses: string[] } | null;
  export function useTerm(termId: string): { term?: Term; error?: string; loading: boolean };
  export function useSolver(req: SolveRequest | null): { result?: SolveResult; diagnosis?: Diagnosis; running: boolean };
  ```
- Varsayılan prefs: `{ freeDays: [], earliestHour: null, minimizeGaps: true, maxConflictHours: 0 }`.

- [ ] **Step 1: Failing tests:** `decodeState(encodeState(x), codes)` → x; bilinmeyen ders kodu atlanıp `unknownCourses`'ta döner (Review Focus 5); bozuk hash → `null`; store `addCourse` aynı dersi iki kez eklemez; varsayılan prefs yukarıdaki değerler.
- [ ] **Step 2:** FAIL → **Step 3:** uygula; `useSolver` istekleri Worker'a gönderir, yeni istek gelince eskisini yok sayar → **Step 4:** PASS. Commit: `feat: uygulama durumu, worker ve paylaşım linki`.

---

### Task 9: Haftalık tablo ve ders seçimi arayüzü

**Files:**
- Create: `src/ui/WeeklyGrid.tsx`, `src/ui/CourseSearch.tsx`, `src/ui/Cart.tsx`, `src/ui/SectionPicker.tsx`, `src/ui/TermSelect.tsx`
- Modify: `src/App.tsx`
- Test: `src/ui/WeeklyGrid.test.tsx`, `src/ui/SectionPicker.test.tsx`, `src/ui/CourseSearch.test.tsx`

**Interfaces:**
- Consumes: store, `useTerm`, `warningsForSection`, `CourseOption`, `Schedule`.
- Produces: `<WeeklyGrid options={CourseOption[]} courses={Course[]} conflictSlots? />` — satırlar 09:00–22:00 + "Online", sütunlar Pazartesi–Pazar (SIS çizelgesi gibi: hücrede kalın `KOD.ŞUBE`, hoca, derslik); çakışan hücre kırmızı.

- [ ] **Step 1: Failing tests:**
  - `WeeklyGrid`: CMPE 351.02 → "Cuma" sütunu, "09:00" satırında `CMPE 351.02` ve `S-E1 305`; çakışma hücresi `data-conflict="true"`; online şube "Online" satırında.
  - `SectionPicker`: sepette EEEN 103.01/0101 seçiliyken CMPE 321.01 satırında `⚠ EEEN 103 ile Salı 16:00'da çakışır` metni görünür.
  - `CourseSearch`: "veri" yazınca "CMPE 351 Veritabanı Sistemleri" listelenir; "cmpe351" (boşluksuz, küçük harf) de bulur.
- [ ] **Step 2:** FAIL → **Step 3:** uygula; mobilde (<640px) tablo gün sekmelerine dönüşür → **Step 4:** PASS. Commit: `feat: haftalık tablo, arama ve şube seçimi`.

---

### Task 10: Sonuçlar, tercihler, açıklama paneli

**Files:**
- Create: `src/ui/Preferences.tsx`, `src/ui/Results.tsx`, `src/ui/Diagnosis.tsx`, `src/ui/EmptyState.tsx`
- Modify: `src/App.tsx`
- Test: `src/ui/Results.test.tsx`, `src/ui/Diagnosis.test.tsx`

**Interfaces:**
- Consumes: `useSolver`, store, `WeeklyGrid`, `Diagnosis`.

- [ ] **Step 1: Failing tests:**
  - Sonuç varken "12 program bulundu" ve ilk program tabloda; `truncated` ise "İlk 200 program gösteriliyor".
  - Sonuç yokken `Diagnosis` "EEEN 103 ve CMPE 331 her durumda Salı 10:00'da çakışıyor" + "CMPE 411'i bırakırsan 3 program var" + "Çakışmaya izin ver" düğmesi (tıklanınca `maxConflictHours: 1`).
  - Çakışmalı programda kırmızı not: "Bu program danışman onayı gerektirir".
  - Boş sepet → "Almak istediğin dersleri arayıp ekle" (Review Focus 4).
  - Footer'da yüklü dönemin `updatedAt` değeri: "Veri güncellemesi: 4 Aralık 2026".
- [ ] **Step 2:** FAIL → **Step 3:** uygula (tercihler: boş gün seçimi, en erken saat, boşlukları azalt, izin verilen çakışma saati 0–6, "paylaşım linkini kopyala") → **Step 4:** PASS. Commit: `feat: sonuçlar, tercihler ve açıklama`.

---

### Task 10a: Ders detay ayrıştırıcı

**Files:**
- Create: `src/ingest/parseEctsDetail.ts`, `tests/fixtures/ects-cmpe351-detail-2026-1.html`
- Modify: `src/data/schema.ts` (opsiyonel `detail` alanı), `tools/bookmarklet/entry.ts` (sayfa türünü algıla: `/Course/Schedule` → program, `/Course/Detail` → detay; indirilen dosya `<KOD>.schedule.json` / `<KOD>.detail.json`), `tools/merge-term.ts` (ikisini ders koduna göre birleştir; detay eksikse uyarı, hata değil)
- Test: `src/ingest/parseEctsDetail.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface AssessmentItem { type: string; count: number; percent: number }
  export interface CourseDetail { ects: number; year: number; theoryHours: number; practiceHours: number; workloadHours: number; assessment: AssessmentItem[]; prereqCodes: string[]; weeklyTopics: { week: number; topic: string }[] }
  // Course'a eklenir: detail?: CourseDetail
  export function parseEctsDetail(doc: Document): { code: string; detail: CourseDetail };
  ```

- [ ] **Step 1:** Gerçek fixture (CMPE 351 detay sayfası, tek sayfa, insan gezinmesi).
- [ ] **Step 2: Failing test:** `code: 'CMPE 351'`, `year: 3`, `theoryHours: 3`, `practiceHours: 2`, `workloadHours: 153`, `assessment` = `[{type:'Proje',count:1,percent:50},{type:'Ara Sınav',count:1,percent:25},{type:'Dönem Sonu Sınavı',count:1,percent:25}]` ("Toplam" satırı hariç), `prereqCodes` = `['CMPE 101']`, `weeklyTopics` 17 eleman, `weeklyTopics[13]` = `{ week: 14, topic: 'Normal formlar (2/2)' }`. Değerlendirme tablosu yoksa `assessment: []`, çökme yok.
- [ ] **Step 3:** FAIL → **Step 4:** uygula ("Ders Yükü" metninden saat, "Değerlendirme Yöntemi ve Geçme Kriterleri" tablosundan kalemler) → **Step 5:** PASS. Commit: `feat: ECTS ders detay ayrıştırıcı`.

---

### Task 10b: Tahmini zorluk ve dönem yükü

**Files:**
- Create: `src/difficulty/estimate.ts`, `src/ui/DifficultyBadge.tsx`
- Modify: `tools/merge-term.ts` (puanı birleştirmede hesapla, `Course.difficulty` olarak yaz), `src/ui/Results.tsx` (program başına yük satırı), `src/ui/CourseSearch.tsx` ve `src/ui/Cart.tsx` (rozet)
- Test: `src/difficulty/estimate.test.ts`, `src/ui/DifficultyBadge.test.tsx`

**Interfaces:**
- Consumes: `Course`, `CourseDetail` (Task 10a).
- Produces:
  ```ts
  // data-raw/<term>/difficulty.json — Claude müfredatı okuyarak yazar (spec §7)
  export interface ComponentRating { type: string /* "Ara Sınav" | "Dönem Sonu Sınavı" | "Proje" | ... */; score: number /* 1–10 */; reason: string }
  export interface CourseRating { code: string; components: ComponentRating[] }
  export const difficultyFileSchema: z.ZodType<CourseRating[]>;
  export interface DifficultyEstimate { overall: number /* 1–10, 1 ondalık */; components: (ComponentRating & { percent: number })[]; workloadScore: number /* 1–10 */; tags: string[] }
  export function combineDifficulty(rating: CourseRating, detail: CourseDetail, workloadPercentile: number): DifficultyEstimate;
  export function termLoad(courses: Course[]): { workloadHours: number; avgDifficulty: number | null };
  ```
  `workloadScore = 1 + 9 × workloadPercentile`. `overall = 0.8 × Σ(score × percent)/Σpercent + 0.2 × workloadScore`. Puanı olmayan değerlendirme kalemi ortalamaya girmez. Etiket eşikleri spec §7'deki gibi. Detayı veya puanı olmayan ders → rozet "Veri yok".

- [ ] **Step 1: Failing tests:**
  - CMPE 351 (Proje %50 puan 7, Ara Sınav %25 puan 5, Final %25 puan 6, yük yüzdeliği 0.5 → workloadScore 5.5): `overall = 0.8 × 6.25 + 0.2 × 5.5 = 6.1`; etiketlerde `"Proje ağırlıklı"` var, `"Sınav ağırlıklı"` yok.
  - Puan 11 ya da eksik `reason` → `difficultyFileSchema` hatası.
  - Değerlendirmede olup puanı olmayan kalem → ortalamaya girmez, çökme yok.
  - `termLoad` iki ders (153 + 120 saat) → `workloadHours: 273`.
  - `DifficultyBadge`: "Zorluk 6.1/10 · Proje 7 · Ara sınav 5 · Final 6" yazar; tıklanınca gerekçeler ve "Müfredata dayalı tahmindir, öğrenci görüşü değildir" notu görünür.
- [ ] **Step 2:** FAIL → **Step 3:** uygula; `merge-term.ts` `difficulty.json`'ı okuyup `Course.difficulty` alanına yazar → **Step 4:** PASS. Commit: `feat: ders zorluk puanları ve dönem yükü`.

---

### Task 10c: SIS müfredat ayrıştırıcı ve öğrenci durumu kuralları

**Files:**
- Create: `src/student/parseCurriculum.ts`, `src/student/status.ts`, `src/student/fixtures/mufredat-ornek.txt` (sentetik, gerçek öğrenci verisi YOK)
- Test: `src/student/parseCurriculum.test.ts`, `src/student/status.test.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface CurriculumRow { year: number; semester: 'GÜZ' | 'BAHAR'; item: string /* "CMPE 351" | "CMPE Fakülte Listesi" */; isElectiveSlot: boolean; credits: number; lastTerm: string | null; takenCode: string | null; grade: string | null; note: string /* "Uygun değil", "[2025/1 EEEN 103(F)]", "Packet[…]" */ }
  export function parseCurriculum(text: string): CurriculumRow[]; // tanınmayan satırları atlar; hiç satır yoksa []
  export type CourseState = 'passed-locked' | 'passed-retakeable' | 'failed' | 'in-progress' | 'not-taken';
  export function gradeState(grade: string | null): CourseState;
  export interface StudentStatus { states: Map<string, CourseState>; ineligible: Set<string> /* "Uygun değil" */; rows: CurriculumRow[]; currentYear: number }
  export function buildStatus(rows: CurriculumRow[]): StudentStatus;
  export function prereqWarning(prereqCodes: string[], prereqText: string | undefined, status: StudentStatus): string | null;
  ```
  `isElectiveSlot` = `item` bir ders kodu kalıbına (`^[A-Z]{2,5}(\/[A-Z])? \d{3}`) uymuyorsa true. `currentYear` = IP içeren en büyük yıl, yoksa notu olan en büyük yıl + 1.

- [ ] **Step 1: Failing tests:**
  - Spec §8'deki örnek blok → 5 satır; `EEEN 103` satırı `{ year: 1, semester: 'GÜZ', grade: 'IP', note: '[2025/1 EEEN 103(F)]' }`; `CMPE Fakülte Listesi` satırı `isElectiveSlot: true, takenCode: 'CMPE 411'`; `CMPE 302` satırı `grade: null, note: 'Uygun değil'`.
  - Yapıştırmanın başında/sonunda menü metinleri ("Ders Çizelgesi", "Öğrenci Profili" …) olsa da sonuç aynı.
  - `gradeState`: `'A'|'A-'|'B+'|'B'|'B-'|'C+'|'C'` → `passed-locked`; `'C-'|'D+'|'D'` → `passed-retakeable`; `'F'|'FF'|'FX'|'NA'` → `failed`; `'IP'` → `in-progress`; `null`/`''`/`'W'` → `not-taken`.
  - Aynı ders iki kez geçiyorsa (tekrar) son kayıt dönemi kazanır.
  - `prereqWarning(['CMPE 101'], 'CMPE 101', status)` CMPE 101 = D iken `null`; CMPE 101 yokken `'Ön koşul CMPE 101 ders durumunda görünmüyor'`; `prereqText` "COMP 381 veya MIS 302" ve biri geçilmişse `null`.
  - Boş metin → `[]`, çökme yok.
- [ ] **Step 2:** FAIL → **Step 3:** uygula → **Step 4:** PASS. Commit: `feat: SIS müfredat ayrıştırıcı ve öğrenci durumu`.

---

### Task 10d: Seçmeli listeleri ve "Benim durumum" paneli

**Files:**
- Create: `src/ingest/parseEctsElectiveList.ts`, `tests/fixtures/ects-elective-cmpe-fakulte.html`, `src/student/suggestions.ts`, `src/ui/MyStatus.tsx`
- Modify: `src/data/schema.ts` (`Term.electiveLists?: { name: string; codes: string[] }[]`), `tools/bookmarklet/entry.ts` (`/Elective/Detail` → `<liste-adı>.p<sayfa>.elective.json`), `tools/merge-term.ts` (aynı listenin sayfalarını birleştir), `src/state/store.ts` (`curriculumText`, `rememberStatus`, `clearStatus()`; öğrenci verisi `encodeState`'e GİRMEZ), `src/ui/CourseSearch.tsx` (passed-locked gizli, passed-retakeable etiketli, ön koşul ve "SIS uygun değil" uyarıları), `src/App.tsx`
- Test: `src/ingest/parseEctsElectiveList.test.ts`, `src/student/suggestions.test.ts`, `src/ui/MyStatus.test.tsx`, `src/state/urlState.test.ts` (ek)

**Interfaces:**
- Consumes: `StudentStatus`, `buildStatus`, `parseCurriculum`, `prereqWarning` (Task 10c); `Term`, `DifficultyEstimate`.
- Produces:
  ```ts
  export function parseEctsElectiveList(doc: Document): { name: string; page: number; codes: string[] };
  export interface Suggestions {
    autoRequired: string[];                                   // failed + bu dönem açık
    curriculum: string[];                                     // currentYear'a kadar, geçilmemiş, açık zorunlu dersler
    electiveSlots: { slot: string; credits: number; options: string[] }[]; // boş seçmeli kalemleri
  }
  export function buildSuggestions(status: StudentStatus, term: Term): Suggestions;
  ```
  "Tüm Seçmeli Dersler Listesi" kalemi: `options` = dönemdeki, öğrencinin müfredat satırlarında olmayan, `passed-locked` olmayan tüm dersler. Bilinmeyen liste adı → `options: []` ve panelde "Bu listenin dersleri henüz eklenmedi".

- [ ] **Step 1: Failing tests:**
  - Liste fixture'ı → `name: 'CMPE Fakülte Listesi'`, `codes` `'CMPE 305'` ve `'EEEN 204'` içerir, `page: 1`.
  - `buildSuggestions`: F alınmış ve dönemde açık ders `autoRequired`'da; C ile geçilmiş ders hiçbir listede yok; C- ile geçilmiş ders seçmeli seçeneklerinde var; boş "CMPE Fakülte Listesi" kalemi dönemde açık liste derslerini içerir.
  - `MyStatus`: yapıştır → "2 ders otomatik eklendi (alttan)" ve seçmeli boşlukları görünür; "Verilerimi sil" → localStorage anahtarı silinir, panel boşalır.
  - `encodeState` çıktısı, öğrenci durumu yüklüyken de not/müfredat içermez.
  - `CourseSearch`: passed-locked ders aramada çıkmaz; ön koşul uyarısı rozet olarak görünür.
- [ ] **Step 2:** FAIL → **Step 3:** uygula → **Step 4:** PASS. Commit: `feat: seçmeli listeleri ve öğrenci durumu paneli`.

---

### Task 11: Gerçek veri (Güz 2026, ardından Bahar 2027)

**Files:**
- Create: `data-raw/2026-1/*.json`, `public/data/2026-1.json`, `public/data/terms.json`

- [ ] **Step 1:** CMPE müfredatındaki dersler + CMPE öğrencilerinin sık aldığı dış dersler (MATH, PHYS, EEEN, BUS, seçmeli havuzu) listesini `docs/veri-guncelleme.md`'ye yaz (kaynak: ECTS "Zorunlu Olduğu Bölümler" + SIS "Mevcut Müfredat", proje sahibi doğrular).
- [ ] **Step 2:** Proje sahibi (veya tarayıcı panelinde Claude, sayfa sayfa) her ders sayfasını açıp bookmarklet'e tıklar; dosyalar `data-raw/2026-1/`'e.
  Her ders için hem program hem detay sayfası.
- [ ] **Step 3:** `npm run merge -- --term 2026-1 --label "2026-2027 Güz"` → hatasız.
- [ ] **Step 3b:** Claude `docs/zorluk-olcegi.md`'yi (1–10 ölçek tanımı, her seviyeye örnek) yazar. Ardından her dersin detayını (haftalık konular, değerlendirme, ön koşul, yük) okuyup `data-raw/2026-1/difficulty.json`'a kalem bazında puan + gerekçe yazar.
- [ ] **Step 3c:** En zor 10 / en kolay 10 listesini proje sahibine göster. Proje sahibinin düzeltmelerini (örn. "EC 101 kolay") dosyaya işle ve `npm run merge`'ü yeniden çalıştır.
- [ ] **Step 4:** Doğrulama: proje sahibinin SIS'teki Güz programındaki 14 şube satırı birleşik dosyada aynı gün/saat/derslikle bulunuyor (elle karşılaştırma, sonuç commit mesajına).
- [ ] **Step 5:** Commit: `data: 2026-2027 Güz`. Bahar programı ECTS'de yayınlanınca aynı adımlar `2026-2` için.

---

### Task 12: Yayın, analitik, uçtan uca testler, README

**Files:**
- Create: `e2e/happy-path.spec.ts`, `playwright.config.ts`, `vercel.json` (gerekirse)
- Modify: `src/main.tsx` (`<Analytics />`), `README.md`, `.github/workflows/ci.yml` (e2e işi)

- [ ] **Step 1: Failing e2e:** siteyi aç → "CMPE 351" ara, ekle → "CMPE 321" ekle → program tablosu görünür → linki kopyala, yeni sayfada aç → aynı sepet geliyor. İkinci senaryo: mobil viewport (375×812), yatay kaydırma yok.
- [ ] **Step 2:** FAIL → **Step 3:** eksikleri düzelt → **Step 4:** `npm run e2e` PASS.
- [ ] **Step 5:** `@vercel/analytics` ekle; "program oluşturuldu" özel olayı (kişisel veri yok).
- [ ] **Step 6:** Proje sahibi GitHub reposunu ve Vercel projesini kendi hesabında oluşturur ve bağlar (Claude hesap açmaz). Canlı link README'ye.
- [ ] **Step 7:** README: canlı demo linki, GIF, problem hikâyesi (4 çakışmalı program), algoritma açıklaması (bit maskeleri + geri izleme + budama), veri etiği notu, mimari şeması, test/CI rozetleri. Commit: `docs: README ve yayın`.
