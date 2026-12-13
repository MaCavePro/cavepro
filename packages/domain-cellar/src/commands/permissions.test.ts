import { ForbiddenError, type TenantCtx } from "@cavepro/platform";
import { describe, expect, it } from "vitest";
import { createWine } from "./create-wine";
import { updateSkuPrice } from "./update-sku-price";

const ctx = (roles: TenantCtx["roles"]): TenantCtx => ({
  userId: "u1",
  tenantId: "t1",
  roles,
  locale: "fr",
  timeZone: "Europe/Paris",
  requestId: "test",
});

// The permission check runs before any database access, so these need no database.
describe("command permissions", () => {
  it("refuses wine creation to a server", async () => {
    await expect(createWine(ctx(["server"]), { producer: "X", colour: "red" })).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("refuses price changes to a server", async () => {
    await expect(
      updateSkuPrice(ctx(["server"]), { skuId: crypto.randomUUID(), priceCents: 1000 } as never),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});
