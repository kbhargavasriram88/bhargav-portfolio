"use client";

import React, { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import {
  CreativeDictionary,
  CreativeLang,
  getCreativeDictionary,
} from "@/lib/i18n/creative";

const LANG_STORAGE_KEY = "creative_lang";
const LANG_EVENT = "creative-lang-change";

function subscribeLang(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LANG_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LANG_EVENT, callback);
  };
}

function getLangSnapshot(): CreativeLang {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    return saved === "te" ? "te" : "en";
  } catch {
    return "en";
  }
}

interface CreativeLanguageContextValue {
  lang: CreativeLang;
  setLang: (next: CreativeLang) => void;
  t: CreativeDictionary;
}

const CreativeLanguageContext = createContext<CreativeLanguageContextValue | null>(null);

export function CreativeLanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const lang = useSyncExternalStore<CreativeLang>(
    subscribeLang,
    getLangSnapshot,
    () => "en"
  );

  const value = useMemo<CreativeLanguageContextValue>(() => {
    const setLang = (next: CreativeLang) => {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, next);
        window.dispatchEvent(new Event(LANG_EVENT));
      } catch {
        // Ignore storage errors in restricted environments
      }
    };

    return {
      lang,
      setLang,
      t: getCreativeDictionary(lang),
    };
  }, [lang]);

  return (
    <CreativeLanguageContext.Provider value={value}>
      <div lang={lang} className="creative-theme min-h-screen flex flex-col relative">
        {children}
      </div>
    </CreativeLanguageContext.Provider>
  );
}

export function useCreativeLanguage() {
  const ctx = useContext(CreativeLanguageContext);
  if (!ctx) {
    throw new Error("useCreativeLanguage must be used within CreativeLanguageProvider");
  }
  return ctx;
}
