import { z } from "zod";

/** Zod-branded ids (ADR-012): a SkuId can never be passed where a WineId is expected. */
export const WineId = z.uuid().brand<"WineId">();
export type WineId = z.infer<typeof WineId>;

export const VintageId = z.uuid().brand<"VintageId">();
export type VintageId = z.infer<typeof VintageId>;

export const SkuId = z.uuid().brand<"SkuId">();
export type SkuId = z.infer<typeof SkuId>;

export const Colour = z.enum(["red", "white", "rose", "orange"]);
export type Colour = z.infer<typeof Colour>;

/** A vintage year, or null for a non-vintage wine. */
export const Year = z.number().int().min(1800).max(2200).nullable();
