import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_PREFS, type CartItem, type Preferences } from '../solver/solve.ts';
import { restorePersisted } from './restore.ts';
import { safeStorage } from './safeStorage.ts';

export const STORAGE_KEY = 'clashless:v1';

export interface SavedPlan {
  name: string;
  termId: string;
  cart: CartItem[];
  prefs: Preferences;
  savedAt: string;
}

interface State {
  termId: string;
  cart: CartItem[];
  prefs: Preferences;
  /** SIS "Mevcut Müfredat" metni — yalnızca bu tarayıcıda; rememberStatus kapalıysa diske yazılmaz. */
  curriculumText: string;
  rememberStatus: boolean;
  /** Adlandırılmış planlar (öğrenci notu içermez) */
  savedPlans: SavedPlan[];
  /** Otomatik "alttan" eklenmiş dersler ("2026-2:CMPE 351"): kullanıcı çıkarırsa tekrar eklenmez. */
  autoAdded: string[];
  /** Favori programlar: seçilen section kimlikleri ("A.01|B.02") */
  favorites: string[];
  /** Öğrencinin AKTS sınırı (danışmanın verdiği); null = belirtilmedi */
  ectsLimit: number | null;
  /** "Bölümünü seç" (ders durumu yapıştırılmadığında); not içermez */
  programChoice: { programId: string; year: number; semester: 'GÜZ' | 'BAHAR' } | null;
}

interface Actions {
  setTerm(termId: string): void;
  addCourse(code: string, required?: boolean): void;
  removeCourse(code: string): void;
  /** G-033: isteğe bağlı dersi diğer isteğe bağlılar arasında yukarı/aşağı taşı */
  moveOptional(code: string, dir: -1 | 1): void;
  toggleRequired(code: string): void;
  setCourseRequired(code: string, required: boolean): void;
  setAllowCrossLab(code: string, value: boolean): void;
  pinSection(code: string, sectionId: string): void;
  excludeSection(code: string, sectionId: string): void;
  setPrefs(p: Partial<Preferences>): void;
  setCurriculum(text: string, remember: boolean): void;
  clearStatus(): void;
  replace(s: Pick<State, 'termId' | 'cart' | 'prefs'>): void;
  savePlan(name: string): void;
  /** G-052: gösterilen programı section'ları sabitlenmiş olarak plan kaydet */
  saveSchedulePlan(name: string, options: { courseCode: string; sectionIds: string[] }[]): void;
  markAutoAdded(key: string): void;
  loadPlan(name: string): void;
  deletePlan(name: string): void;
  /** K-080: "A planı (kopya)", gerekirse "(kopya 2)" */
  copyPlan(name: string): void;
  reset(): void;
  /** Geri al: önceki sepeti olduğu gibi koy */
  setCart(cart: CartItem[]): void;
  clearCart(): void;
  /** Gösterilen programın section'larını sabitle ("Bu programı kilitle") */
  lockSchedule(options: { courseCode: string; sectionIds: string[] }[]): void;
  unlockAll(): void;
  /** Yalnız bu derslerin sabitlerini kaldır (kilidi aç: elle sabitlenen diğer section'lar kalır) */
  unlockCourses(codes: string[]): void;
  toggleFavorite(key: string): void;
  /** Favorileri topluca koy (sil ve geri al) */
  setFavorites(keys: string[]): void;
  setEctsLimit(limit: number | null): void;
  setProgramChoice(choice: State['programChoice']): void;
  /** Silinen planı geri koy (geri al) */
  restorePlan(plan: SavedPlan): void;
  /** Planları topluca koy (dosyadan yükleme ve geri al) */
  setPlans(plans: SavedPlan[]): void;
}

const initial = (): State => ({
  termId: '',
  cart: [],
  prefs: { ...DEFAULT_PREFS },
  curriculumText: '',
  rememberStatus: false,
  savedPlans: [],
  autoAdded: [],
  favorites: [],
  ectsLimit: null,
  programChoice: null,
});

const toggle = (list: string[] | undefined, id: string) =>
  list?.includes(id) ? list.filter((x) => x !== id) : [...(list ?? []), id];

export const useStore = create<State & Actions>()(
  persist(
    (set) => {
      const update = (code: string, fn: (i: CartItem) => CartItem) =>
        set((s) => ({ cart: s.cart.map((i) => (i.courseCode === code ? fn(i) : i)) }));
      return {
        ...initial(),
        setTerm: (termId) =>
          set((s) =>
            s.termId === termId
              ? s
              : // Dönem değişince sepet boşalır; o dönemin alttan dersleri yeniden eklenebilsin.
                { termId, cart: [], autoAdded: s.autoAdded.filter((k) => !k.startsWith(`${termId}:`)) },
          ),
        addCourse: (code, required = true) =>
          set((s) =>
            s.cart.some((i) => i.courseCode === code)
              ? s
              : { cart: [...s.cart, { courseCode: code, required, allowCrossLab: false }] },
          ),
        removeCourse: (code) => set((s) => ({ cart: s.cart.filter((i) => i.courseCode !== code) })),
        moveOptional: (code, dir) =>
          set((s) => {
            const opt = s.cart.map((it, i) => ({ it, i })).filter((x) => !x.it.required);
            const at = opt.findIndex((x) => x.it.courseCode === code);
            const other = opt[at + dir];
            if (at === -1 || !other) return s;
            const cart = [...s.cart];
            [cart[opt[at]!.i], cart[other.i]] = [cart[other.i]!, cart[opt[at]!.i]!];
            return { cart };
          }),
        toggleRequired: (code) => update(code, (i) => ({ ...i, required: !i.required })),
        setCourseRequired: (code, required) => update(code, (i) => ({ ...i, required })),
        setAllowCrossLab: (code, value) => update(code, (i) => ({ ...i, allowCrossLab: value })),
        pinSection: (code, id) =>
          update(code, (i) => ({ ...i, pinnedSectionIds: toggle(i.pinnedSectionIds, id) })),
        excludeSection: (code, id) =>
          update(code, (i) => ({ ...i, excludedSectionIds: toggle(i.excludedSectionIds, id) })),
        setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
        setCurriculum: (text, remember) => set({ curriculumText: text, rememberStatus: remember }),
        clearStatus: () => set({ curriculumText: '', rememberStatus: false }),
        replace: (next) => set({ termId: next.termId, cart: next.cart, prefs: next.prefs }),
        savePlan: (name) =>
          set((s) => {
            const plan: SavedPlan = {
              name,
              termId: s.termId,
              cart: structuredClone(s.cart),
              prefs: structuredClone(s.prefs),
              savedAt: new Date().toISOString(),
            };
            const rest = s.savedPlans.filter((p) => p.name !== name);
            const idx = s.savedPlans.findIndex((p) => p.name === name);
            return {
              savedPlans:
                idx === -1 ? [...rest, plan] : s.savedPlans.map((p) => (p.name === name ? plan : p)),
            };
          }),
        saveSchedulePlan: (name, options) =>
          set((s) => {
            const ids = new Map(options.map((o) => [o.courseCode, o.sectionIds]));
            const plan: SavedPlan = {
              name,
              termId: s.termId,
              cart: structuredClone(s.cart).map((i) =>
                ids.has(i.courseCode) ? { ...i, pinnedSectionIds: [...ids.get(i.courseCode)!] } : i,
              ),
              prefs: structuredClone(s.prefs),
              savedAt: new Date().toISOString(),
            };
            return { savedPlans: [...s.savedPlans.filter((p) => p.name !== name), plan] };
          }),
        loadPlan: (name) =>
          set((s) => {
            const p = s.savedPlans.find((x) => x.name === name);
            return p
              ? {
                  termId: p.termId,
                  cart: structuredClone(p.cart),
                  prefs: { ...DEFAULT_PREFS, ...structuredClone(p.prefs) },
                }
              : s;
          }),
        markAutoAdded: (key) =>
          set((s) => (s.autoAdded.includes(key) ? s : { autoAdded: [...s.autoAdded, key] })),
        copyPlan: (name) =>
          set((s) => {
            const src = s.savedPlans.find((p) => p.name === name);
            if (!src) return s;
            const taken = new Set(s.savedPlans.map((p) => p.name));
            let copy = `${name} (kopya)`;
            for (let n = 2; taken.has(copy); n++) copy = `${name} (kopya ${n})`;
            return {
              savedPlans: [
                ...s.savedPlans,
                { ...structuredClone(src), name: copy, savedAt: new Date().toISOString() },
              ],
            };
          }),
        deletePlan: (name) => set((s) => ({ savedPlans: s.savedPlans.filter((p) => p.name !== name) })),
        reset: () => set(initial()),
        setCart: (cart) => set({ cart: structuredClone(cart) }),
        clearCart: () => set({ cart: [] }),
        lockSchedule: (options) =>
          set((s) => {
            const ids = new Map(options.map((o) => [o.courseCode, o.sectionIds]));
            return {
              cart: s.cart.map((i) =>
                ids.has(i.courseCode) ? { ...i, pinnedSectionIds: [...ids.get(i.courseCode)!] } : i,
              ),
            };
          }),
        setEctsLimit: (ectsLimit) => set({ ectsLimit }),
        setProgramChoice: (programChoice) => set({ programChoice }),
        restorePlan: (plan) =>
          set((s) => ({ savedPlans: [...s.savedPlans.filter((p) => p.name !== plan.name), plan] })),
        setPlans: (plans) => set({ savedPlans: structuredClone(plans) }),
        toggleFavorite: (key) =>
          set((s) => ({
            favorites: s.favorites.includes(key)
              ? s.favorites.filter((k) => k !== key)
              : [...s.favorites, key],
          })),
        unlockCourses: (codes) =>
          set((s) => ({
            cart: s.cart.map((i) => (codes.includes(i.courseCode) ? { ...i, pinnedSectionIds: [] } : i)),
          })),
        setFavorites: (favorites) => set({ favorites: [...favorites] }),
        unlockAll: () => set((s) => ({ cart: s.cart.map((i) => ({ ...i, pinnedSectionIds: [] })) })),
      };
    },
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      // Kayıt alan alan doğrulanır: bozuk ya da eski sürümde olmayan alan varsayılana döner, diğerleri kalır.
      merge: (persisted, current) => ({ ...current, ...restorePersisted(persisted) }),
      partialize: (s) => ({
        termId: s.termId,
        cart: s.cart,
        prefs: s.prefs,
        savedPlans: s.savedPlans,
        autoAdded: s.autoAdded,
        favorites: s.favorites,
        ectsLimit: s.ectsLimit,
        programChoice: s.programChoice,
        ...(s.rememberStatus ? { curriculumText: s.curriculumText, rememberStatus: true } : {}),
      }),
    },
  ),
);
