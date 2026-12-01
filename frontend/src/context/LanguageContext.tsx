"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  categoryLabel,
  localizedProduct,
  statusLabel,
  translate,
  type Lang,
  type TranslationKey,
} from "@/lib/i18n";
import type { Category, OrderStatus } from "@/lib/types";

type LanguageCtx = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  tc: (category: Category | string) => string;
  ts: (status: OrderStatus | string) => string;
  tp: <T extends { name: string; description: string; specs: string[] }>(product: T) => T;
};

const Ctx = createContext<LanguageCtx | null>(null);
const STORAGE_KEY = "deava-lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === "fr" || raw === "en") setLangState(raw);
    } catch {
      // Ignore unavailable storage and keep the default language.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore unavailable storage; the language still applies for this session.
    }
  }, [lang]);

  const setLang = useCallback((next: Lang) => setLangState(next), []);
  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  );
  const tc = useCallback((category: Category | string) => categoryLabel(lang, category), [lang]);
  const ts = useCallback((status: OrderStatus | string) => statusLabel(lang, status), [lang]);
  const tp = useCallback(<T extends { name: string; description: string; specs: string[] }>(product: T) => localizedProduct(product, lang), [lang]);

  return <Ctx.Provider value={{ lang, setLang, t, tc, ts, tp }}>{children}</Ctx.Provider>;
}

export function useLanguage() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}
