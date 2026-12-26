"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { makeI18n, type Lang, type ShopMessages } from "@/lib/i18n";

type I18n = ReturnType<typeof makeI18n<ShopMessages>>;
const Context = createContext<I18n | null>(null);

export function I18nProvider({ lang, messages, children }: { lang: Lang; messages: ShopMessages; children: ReactNode }) {
  const value = useMemo(() => makeI18n(lang, messages), [lang, messages]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

/** The current language's texts and helpers, for client components in the shop. */
export function useI18n(): I18n {
  const value = useContext(Context);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
