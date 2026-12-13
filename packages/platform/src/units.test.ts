import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseEuroToCents } from "./units";

describe("parseEuroToCents", () => {
  it.each([
    ["1 234,50", 123450],
    ["1.234,50", 123450],
    ["1234.50", 123450],
    ["12,5 €", 1250],
    ["0,99", 99],
  ])("parses %s", (raw, cents) => {
    expect(parseEuroToCents(raw)).toBe(cents);
  });

  it("rejects text that is not an amount", () => {
    expect(() => parseEuroToCents("douze euros")).toThrow();
  });

  // ADR-009: property-based. Formatting cents the French way and parsing back is lossless.
  it("round-trips any amount printed in French format", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10_000_000_00 }), (cents) => {
        const printed = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2 }).format(cents / 100);
        return parseEuroToCents(printed) === cents;
      }),
    );
  });
});
