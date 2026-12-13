import Decimal from "decimal.js";
import { z } from "zod";

/**
 * Zod-branded value types (ADR-012): no value-object classes, but a millilitre can never be
 * passed where cents are expected. Money and quantities are never JavaScript floats (ADR-009).
 */
export const Ml = z.number().int().nonnegative().brand<"Ml">();
export type Ml = z.infer<typeof Ml>;

export const Cents = z.number().int().nonnegative().brand<"Cents">();
export type Cents = z.infer<typeof Cents>;

/** Common bottle formats in millilitres. Bottles are a display conversion over millilitres. */
export const FORMATS_ML = { half: 375, bottle: 750, magnum: 1500, jeroboam: 3000 } as const;

/** Parses a French-formatted euro amount ("1 234,50", "12,5 €", "1234.50") into exact cents. */
export function parseEuroToCents(raw: string): Cents {
  let s = raw.replace(/[€\s  ]/g, "");
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(s)) throw new Error(`Unparseable amount: ${raw}`);
  const cents = new Decimal(s).mul(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  return Cents.parse(cents.toNumber());
}

export function centsToDecimal(cents: Cents): Decimal {
  return new Decimal(cents).div(100);
}
