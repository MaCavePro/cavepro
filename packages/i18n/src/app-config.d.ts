import type messages from "../messages/fr.json";
import type { formats, Locale } from "./formats";

/**
 * Typed message keys (ADR-015): a missing or misspelt key fails `tsc`.
 * fr.json is the source of truth; every other locale must have the same keys.
 */
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: typeof messages;
    Formats: typeof formats;
  }
}
