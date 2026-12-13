import { skus, vintages, wines } from "@cavepro/db";
import { command, Cents, Ml } from "@cavepro/platform";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { normaliseLabel, skuLabel } from "../labels";
import { SkuId, WineId, Year } from "../types";

export const AddSkuInput = z.object({
  wineId: WineId,
  year: Year,
  formatMl: Ml,
  priceCents: Cents.optional(),
});

export class WineNotFoundError extends Error {
  constructor() {
    super("Wine not found");
    this.name = "WineNotFoundError";
  }
}

/** Adds a SKU (vintage + format) to a wine, creating the vintage if it does not exist yet. */
export const addSku = command({
  name: "sku.added",
  input: AddSkuInput,
  permission: { resource: "wine", action: "create" },
  run: async (tx, ctx, input) => {
    const [wine] = await tx
      .select()
      .from(wines)
      .where(and(eq(wines.tenantId, ctx.tenantId), eq(wines.id, input.wineId)));
    if (!wine) throw new WineNotFoundError();

    await tx
      .insert(vintages)
      .values({ tenantId: ctx.tenantId, wineId: wine.id, year: input.year })
      .onConflictDoNothing();
    const [vintage] = await tx
      .select({ id: vintages.id })
      .from(vintages)
      .where(
        and(
          eq(vintages.tenantId, ctx.tenantId),
          eq(vintages.wineId, wine.id),
          input.year === null ? isNull(vintages.year) : eq(vintages.year, input.year),
        ),
      );

    const label = skuLabel({ producer: wine.producer, cuvee: wine.cuvee, year: input.year, formatMl: input.formatMl });
    const [sku] = await tx
      .insert(skus)
      .values({
        tenantId: ctx.tenantId,
        vintageId: vintage!.id,
        formatMl: input.formatMl,
        label,
        searchLabel: normaliseLabel(label),
        priceCents: input.priceCents ?? null,
      })
      .returning({ id: skus.id });
    return { skuId: SkuId.parse(sku!.id) };
  },
});
