/**
 * Service (bar) bounded context, ADR-012: pours, glass and bottle sales, by-the-glass pricing.
 * Records stock changes only through the cellar's public commands (@cavepro/cellar-public).
 * Switched on per tenant by the `module-bar` entitlement flag.
 */
export const BAR_MODULE = "bar" as const;
