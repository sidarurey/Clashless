import type { StateStorage } from 'zustand/middleware';

/** localStorage'a erişilemeyen ortamlarda (gizli sekme, engelli site verisi) sessizce bellekte kalır. */
export const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      /* yok say */
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* yok say */
    }
  },
};
