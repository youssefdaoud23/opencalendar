import "server-only";
import { headers } from "next/headers";
import { cache } from "react";
import { getSession } from "@/lib/auth/session";
import { getEnv } from "@/lib/env";
import { browserLocale, normalizeLocale } from "./messages";

/** Saved account preference wins; anonymous visitors use their browser preference. */
export const requestLocale = cache(async () => {
  const [session, requestHeaders] = await Promise.all([getSession(), headers()]);
  return normalizeLocale(session?.user.locale) ?? browserLocale(requestHeaders.get("accept-language"), getEnv().DEFAULT_LOCALE);
});
