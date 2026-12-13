import Decimal from "decimal.js";

type Translate = (key: "bottles" | "centilitres", values: { count: number }) => string;

/**
 * Volumes are always shown in cellar units (ADR-015); raw millilitres never reach the screen.
 * From one full bottle up, the volume reads in bottles (one decimal); below, in centilitres.
 * `t` is `useTranslations("common.volume")` or `getTranslations("common.volume")`.
 */
export function formatVolume(t: Translate, input: { ml: number; formatMl: number }): string {
  const ml = new Decimal(input.ml);
  if (input.formatMl > 0 && ml.abs().gte(input.formatMl)) {
    const bottles = ml.div(input.formatMl).toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toNumber();
    return t("bottles", { count: bottles });
  }
  return t("centilitres", { count: ml.div(10).toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toNumber() });
}
