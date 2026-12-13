/**
 * Recipes (cocktails) bounded context, ADR-012: recipes, ingredient costs, cocktail ROI.
 * Reads stock levels from the cellar's public entry point (@cavepro/cellar-public).
 * Switched on per tenant by the `module-cocktails` entitlement flag.
 */
export const COCKTAILS_MODULE = "cocktails" as const;
