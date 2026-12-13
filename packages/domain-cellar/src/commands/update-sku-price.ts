import { skus } from "@cavepro/db";
import { command, Cents } from "@cavepro/platform";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { SkuId } from "../types";

export const UpdateSkuPriceInput = z.object({
  skuId: SkuId,
  priceCents: Cents,
});

export const updateSkuPrice = command({
  name: "sku.price.updated",
  input: UpdateSkuPriceInput,
  permission: { resource: "wine", action: "update" },
  run: async (tx, ctx, input) => {
    const [row] = await tx
      .update(skus)
      .set({ priceCents: input.priceCents })
      .where(and(eq(skus.tenantId, ctx.tenantId), eq(skus.id, input.skuId)))
      .returning({ id: skus.id });
    return { updated: Boolean(row) };
  },
});
