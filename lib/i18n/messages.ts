/** Shared translation lookup. Unknown strings fall back to English. */
import { LOCALES, type Locale } from "./config";
import { frenchMessages } from "./locales/fr";
import { russianMessages } from "./locales/ru";
export { frenchMessages } from "./locales/fr";
export type { Locale } from "./config";

const catalogs: Partial<Record<Locale, Readonly<Record<string, string>>>> = { fr: frenchMessages, ru: russianMessages };

export function normalizeLocale(value?: string | null): Locale | undefined {
  const lang = value?.trim().toLowerCase().split("-")[0];
  return LOCALES.find((locale) => locale === lang);
}

/** Honor browser quality weights; ignore unsupported or explicitly disabled languages. */
export function browserLocale(header: string | null, fallback: Locale = "en"): Locale {
  const candidates = (header ?? "").split(",").map((part) => {
    const [tag, ...params] = part.trim().split(";");
    const quality = params.find((p) => p.trim().startsWith("q="));
    return { locale: normalizeLocale(tag), q: quality ? Number(quality.trim().slice(2)) : 1 };
  }).filter((candidate) => candidate.locale && candidate.q > 0 && candidate.q <= 1).sort((a, b) => b.q - a.q);
  return candidates[0]?.locale ?? fallback;
}

export function translate(locale: string, message: string, values: Record<string, string | number> = {}): string {
  const normalized = normalizeLocale(locale);
  const catalog = normalized ? catalogs[normalized] : undefined;
  const text = catalog && Object.hasOwn(catalog, message) ? catalog[message] : message;
  return text.replace(/\{(\w+)\}/g, (match, key: string) => Object.hasOwn(values, key) ? String(values[key]) : match);
}
