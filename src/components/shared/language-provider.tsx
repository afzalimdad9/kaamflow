"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";

import {
  isLanguage,
  LANGUAGE_STORAGE_KEY,
  translate,
  type Language,
  type TranslationKey,
  type TranslationValues,
} from "@/lib/i18n";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, values?: TranslationValues) => string;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const listeners = new Set<() => void>();
let currentLanguage: Language = "en";

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

export const languageStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);

    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot(): Language {
    if (typeof window === "undefined") {
      return currentLanguage;
    }

    try {
      const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);

      if (isLanguage(stored)) {
        return stored;
      }
    } catch {
      return currentLanguage;
    }

    return currentLanguage;
  },

  getServerSnapshot(): Language {
    return "en";
  },

  set(next: Language) {
    currentLanguage = next;

    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      currentLanguage = next;
    }

    notify();
  },
};

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const language = useSyncExternalStore(
    languageStore.subscribe,
    languageStore.getSnapshot,
    languageStore.getServerSnapshot,
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ur" ? "rtl" : "ltr";
  }, [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage: languageStore.set,
      t: (key, values) => translate(language, key, values),
    }),
    [language],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider.");
  }

  return context;
}
