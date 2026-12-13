import { db, skus, vintages, wines } from "@cavepro/db";
import type { TenantCtx } from "@cavepro/platform";
import { and, asc, eq } from "drizzle-orm";

type Scope = Pick<TenantCtx, "tenantId">;

/** Read model: every SKU of the tenant with its wine and vintage, for the cellar list. */
export async function listSkus(scope: Scope) {
  return db
    .select({
      skuId: skus.id,
      label: skus.label,
      formatMl: skus.formatMl,
      priceCents: skus.priceCents,
      year: vintages.year,
      wineId: wines.id,
      producer: wines.producer,
      cuvee: wines.cuvee,
      appellation: wines.appellation,
      colour: wines.colour,
    })
    .from(skus)
    .innerJoin(vintages, eq(vintages.id, skus.vintageId))
    .innerJoin(wines, eq(wines.id, vintages.wineId))
    .where(and(eq(skus.tenantId, scope.tenantId), eq(vintages.tenantId, scope.tenantId), eq(wines.tenantId, scope.tenantId)))
    .orderBy(asc(wines.producer), asc(vintages.year), asc(skus.formatMl));
}

export type SkuListItem = Awaited<ReturnType<typeof listSkus>>[number];

export async function getWine(scope: Scope, wineId: string) {
  const [wine] = await db
    .select()
    .from(wines)
    .where(and(eq(wines.tenantId, scope.tenantId), eq(wines.id, wineId)));
  return wine ?? null;
}
