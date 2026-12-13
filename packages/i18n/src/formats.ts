import type { Formats } from "next-intl";

/** One shared formats config (ADR-015): euros and French dates. */
export const formats = {
  number: {
    eur: { style: "currency", currency: "EUR" },
    decimal1: { maximumFractionDigits: 1 },
  },
  dateTime: {
    short: { day: "2-digit", month: "2-digit", year: "numeric" },
    long: { day: "numeric", month: "long", year: "numeric" },
  },
} satisfies Formats;

export const locales = ["fr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";
