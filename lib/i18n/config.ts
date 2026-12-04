/** Shared locale registry. Turkish currently uses English UI fallback. */
export const LOCALES = ["en", "tr", "fr", "ru"] as const;
export type Locale = (typeof LOCALES)[number];
export const LOCALE_LABELS: Record<Locale, string> = { en: "English", tr: "Türkçe", fr: "Français", ru: "Русский" };
