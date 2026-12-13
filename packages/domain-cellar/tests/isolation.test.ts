import { closeDb, db, organization } from "@cavepro/db";
import type { TenantCtx } from "@cavepro/platform";
import { inArray } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addSku, createWine, getWine, listSkus, updateSkuPrice, type SkuId } from "../src";

/**
 * Tenant isolation gate: every read model and command run as tenant A sees and changes
 * none of tenant B's rows. Runs on the pull request's Neon branch. Add a block for every new
 * query or command module.
 */
const ctx = (tenantId: string): TenantCtx => ({
  userId: "test-user",
  tenantId,
  roles: ["owner"],
  locale: "fr",
  timeZone: "Europe/Paris",
  requestId: "isolation-test",
});
const A = ctx(`test-a-${crypto.randomUUID()}`);
const B = ctx(`test-b-${crypto.randomUUID()}`);

beforeAll(async () => {
  await db.insert(organization).values([
    { id: A.tenantId, name: "Restaurant A", slug: A.tenantId, createdAt: new Date() },
    { id: B.tenantId, name: "Restaurant B", slug: B.tenantId, createdAt: new Date() },
  ]);
});

afterAll(async () => {
  await db.delete(organization).where(inArray(organization.id, [A.tenantId, B.tenantId])); // cascades
  await closeDb();
});

describe("domain-cellar tenant isolation", () => {
  it("never reads or changes another tenant's wines and SKUs", async () => {
    const { wineId: wineB } = await createWine(B, { producer: "Domaine B", colour: "red" });
    const { skuId: skuB } = await addSku(B, { wineId: wineB, year: 2020, formatMl: 750 as never, priceCents: 4000 as never });
    await createWine(A, { producer: "Domaine A", colour: "white" });

    expect(await getWine(A, wineB)).toBeNull();
    expect((await listSkus(A)).map((s) => s.skuId)).not.toContain(skuB);
    await expect(addSku(A, { wineId: wineB, year: 2021, formatMl: 750 as never })).rejects.toThrow("Wine not found");
    expect(await updateSkuPrice(A, { skuId: skuB as SkuId, priceCents: 1 as never })).toEqual({ updated: false });

    const [skuSeenByB] = (await listSkus(B)).filter((s) => s.skuId === skuB);
    expect(skuSeenByB?.priceCents).toBe(4000);
  });
});
