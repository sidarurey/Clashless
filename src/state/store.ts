import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_PREFS, type CartItem, type Preferences } from '../solver/solve.ts';
import { safeStorage } from './safeStorage.ts';

export const STORAGE_KEY = 'clashless:v1';

interface State {
  termId: string;
  cart: CartItem[];
  prefs: Preferences;
}

interface Actions {
  setTerm(termId: string): void;
  addCourse(code: string): void;
  removeCourse(code: string): void;
  toggleRequired(code: string): void;
  setAllowCrossLab(code: string, value: boolean): void;
  pinSection(code: string, sectionId: string): void;
  excludeSection(code: string, sectionId: string): void;
  setPrefs(p: Partial<Preferences>): void;
  replace(s: State): void;
  reset(): void;
}

const initial = (): State => ({ termId: '', cart: [], prefs: { ...DEFAULT_PREFS } });

const toggle = (list: string[] | undefined, id: string) =>
  list?.includes(id) ? list.filter((x) => x !== id) : [...(list ?? []), id];

export const useStore = create<State & Actions>()(
  persist(
    (set) => {
      const update = (code: string, fn: (i: CartItem) => CartItem) =>
        set((s) => ({ cart: s.cart.map((i) => (i.courseCode === code ? fn(i) : i)) }));
      return {
        ...initial(),
        setTerm: (termId) => set((s) => (s.termId === termId ? s : { termId, cart: [] })),
        addCourse: (code) =>
          set((s) =>
            s.cart.some((i) => i.courseCode === code)
              ? s
              : { cart: [...s.cart, { courseCode: code, required: true, allowCrossLab: false }] },
          ),
        removeCourse: (code) => set((s) => ({ cart: s.cart.filter((i) => i.courseCode !== code) })),
        toggleRequired: (code) => update(code, (i) => ({ ...i, required: !i.required })),
        setAllowCrossLab: (code, value) => update(code, (i) => ({ ...i, allowCrossLab: value })),
        pinSection: (code, id) =>
          update(code, (i) => ({ ...i, pinnedSectionIds: toggle(i.pinnedSectionIds, id) })),
        excludeSection: (code, id) =>
          update(code, (i) => ({ ...i, excludedSectionIds: toggle(i.excludedSectionIds, id) })),
        setPrefs: (p) => set((s) => ({ prefs: { ...s.prefs, ...p } })),
        replace: (next) => set(next),
        reset: () => set(initial()),
      };
    },
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ termId: s.termId, cart: s.cart, prefs: s.prefs }),
    },
  ),
);
