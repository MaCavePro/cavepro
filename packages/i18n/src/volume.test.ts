import fc from "fast-check";
import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "../messages/fr.json";
import { formatVolume } from "./volume";

const t = createTranslator({ locale: "fr", messages, namespace: "common.volume" });

describe("formatVolume", () => {
  it("shows bottles from one full bottle", () => {
    expect(formatVolume(t, { ml: 750, formatMl: 750 })).toBe("1 bouteille");
    expect(formatVolume(t, { ml: 1875, formatMl: 750 })).toBe("2,5 bouteilles");
  });

  it("shows centilitres below one bottle", () => {
    expect(formatVolume(t, { ml: 150, formatMl: 750 })).toBe("15 cl");
  });

  it("never prints millilitres", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1_000_000 }), fc.constantFrom(375, 750, 1500, 3000), (ml, formatMl) =>
        !/ml/i.test(formatVolume(t, { ml, formatMl })),
      ),
    );
  });
});
