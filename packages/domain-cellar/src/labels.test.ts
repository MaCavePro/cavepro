import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { normaliseLabel, skuLabel } from "./labels";

describe("normaliseLabel", () => {
  it("matches accented, punctuated and spaced variants", () => {
    expect(normaliseLabel("Château  Saint-Émilion")).toBe(normaliseLabel("chateau saint emilion"));
  });

  // ADR-009: property-based tests for invariants.
  it("is idempotent", () => {
    fc.assert(fc.property(fc.string(), (s) => normaliseLabel(normaliseLabel(s)) === normaliseLabel(s)));
  });

  it("only ever outputs lowercase ascii words separated by single spaces", () => {
    fc.assert(fc.property(fc.string(), (s) => /^([a-z0-9]+( [a-z0-9]+)*)?$/.test(normaliseLabel(s))));
  });
});

describe("skuLabel", () => {
  it("shows NV for non-vintage wines and the format in cl", () => {
    expect(skuLabel({ producer: "Krug", cuvee: "Grande Cuvée", year: null, formatMl: 750 })).toBe(
      "Krug · Grande Cuvée · NV · 75 cl",
    );
  });
});
