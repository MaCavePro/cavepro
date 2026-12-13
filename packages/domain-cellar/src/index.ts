/**
 * Inventory (cellar) bounded context, ADR-012. Internal entry point: other scopes import
 * @cavepro/cellar-public instead (ADR-001 module boundaries).
 */
export { addSku, AddSkuInput, WineNotFoundError } from "./commands/add-sku";
export { createWine, CreateWineInput } from "./commands/create-wine";
export { updateSkuPrice, UpdateSkuPriceInput } from "./commands/update-sku-price";
export { normaliseLabel, skuLabel } from "./labels";
export { getWine, listSkus, type SkuListItem } from "./queries/skus";
export * from "./types";
