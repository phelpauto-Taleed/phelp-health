import type { Locale } from "@/lib/i18n";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface I18nState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggle: () => void;
}

export const useI18nStore = create<I18nState>()(
  persist(
    (set) => ({
      locale: "english",
      setLocale: (locale) => set({ locale }),
      toggle: () =>
        set((state) => ({
          locale: state.locale === "english" ? "swahili" : "english",
        })),
    }),
    { name: "phelp-locale" },
  ),
);
