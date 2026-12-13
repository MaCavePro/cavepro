/**
 * Normalised text used to match a SKU by name ("Ch. Margaux 2015" ≈ "chateau margaux 2015").
 * Lowercase, accents and punctuation removed, whitespace collapsed. Idempotent.
 */
export function normaliseLabel(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Display name of a SKU: producer, cuvée, year (or NV), format. Stored, so it is stable across locales. */
export function skuLabel(parts: {
  producer: string;
  cuvee?: string | null;
  year: number | null;
  formatMl: number;
}): string {
  const year = parts.year === null ? "NV" : String(parts.year);
  const format = parts.formatMl % 10 === 0 ? `${parts.formatMl / 10} cl` : `${parts.formatMl} ml`;
  return [parts.producer, parts.cuvee, year, format].filter(Boolean).join(" · ");
}
