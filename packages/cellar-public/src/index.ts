/**
 * The cellar's public entry point (ADR-001): the only way other modules (bar, cocktails)
 * reach the Inventory context. Commands and read models only; never tables or internals.
 */
export {
  listSkus,
  getWine,
  SkuId,
  WineId,
  Colour,
  type SkuListItem,
} from "@cavepro/domain-cellar";
