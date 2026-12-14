/**
 * Every flag the web app evaluates, exported for the Vercel Toolbar (/.well-known/vercel/flags).
 *
 * - Module entitlements (permanent, per restaurant) and operations switches (permanent, global):
 *   packages/platform/src/flags.ts.
 * - Release flags: declare here with defineReleaseFlag (owner + expiry required, off by default).
 *
 * Example:
 *   export const salesImportFlag = defineReleaseFlag({
 *     key: "sales-import",
 *     description: "CSV import of sales",
 *     owner: "bastien",
 *     expiresOn: "2027-03-31",
 *   });
 */
import { moduleFlags, opsFlags } from "@cavepro/platform/flags";

export const moduleCellarFlag = moduleFlags.cellar;
export const moduleBarFlag = moduleFlags.bar;
export const moduleCocktailsFlag = moduleFlags.cocktails;
export const sentryTunnelFlag = opsFlags.sentryTunnel;
