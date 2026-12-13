import { wines } from "@cavepro/db";
import { command } from "@cavepro/platform";
import { z } from "zod";
import { Colour, WineId } from "../types";

export const CreateWineInput = z.object({
  producer: z.string().trim().min(1).max(120),
  cuvee: z.string().trim().max(120).optional(),
  appellation: z.string().trim().max(120).optional(),
  colour: Colour,
});

export const createWine = command({
  name: "wine.created",
  input: CreateWineInput,
  permission: { resource: "wine", action: "create" },
  run: async (tx, ctx, input) => {
    const [row] = await tx
      .insert(wines)
      .values({ tenantId: ctx.tenantId, ...input })
      .returning({ id: wines.id });
    return { wineId: WineId.parse(row!.id) };
  },
});
