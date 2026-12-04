"use client";

import { createContext, useContext, type ReactNode } from "react";
import { translate, type Locale } from "./messages";

const LocaleContext = createContext<Locale>("en");

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

export function useTranslation() {
  const locale = useLocale();
  return (message: string, values?: Record<string, string | number>) => translate(locale, message, values);
}
