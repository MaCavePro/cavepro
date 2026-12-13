import { getRequestConfig } from "next-intl/server";
import { defaultLocale, formats, type Locale } from "./formats";

const DEFAULT_TIME_ZONE = "Europe/Paris";

/**
 * Builds the next-intl request config for an app (ADR-015). No locale in URLs: the app passes
 * a resolver that reads the session (profile → tenant default → "fr"; time zone of the restaurant,
 * never the browser's).
 */
export function createRequestConfig(
  resolve: () => Promise<{ locale?: Locale; timeZone?: string } | null>,
) {
  return getRequestConfig(async () => {
    const resolved = await resolve();
    const locale = resolved?.locale ?? defaultLocale;
    return {
      locale,
      timeZone: resolved?.timeZone ?? DEFAULT_TIME_ZONE,
      formats,
      messages: (await import(`../messages/${locale}.json`)).default,
    };
  });
}
