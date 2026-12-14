import { vercelAdapter } from "@flags-sdk/vercel";
import type { Adapter } from "flags";
import { flag } from "flags/next";
import type { TenantCtx } from "./context";

type TenantEntities = { tenant: { id: string } };

/**
 * Where a flag's value comes from. With Vercel Flags configured (FLAGS set, required in production
 * by platform/env), the Vercel adapter. Without it (local dev, a fresh preview), the flag's default,
 * so a missing SDK key never breaks a page.
 */
function source<Entities = TenantEntities>(): Adapter<boolean, Entities> {
  if (process.env.FLAGS) return vercelAdapter<boolean, Entities>();
  return { decide: ({ defaultValue }) => defaultValue === true };
}

/**
 * Release flag: a feature merged switched off, turned on by Jonathan per restaurant or role.
 * Must name an owner and an expiry date; clean up two weeks after it reaches 100%.
 * Never put schema changes or tenant isolation behind a flag.
 */
export function defineReleaseFlag(options: {
  key: string;
  description: string;
  owner: string;
  expiresOn: `${number}-${number}-${number}`;
}) {
  return flag<boolean, TenantEntities>({
    key: options.key,
    description: `${options.description} (owner: ${options.owner}, expires: ${options.expiresOn})`,
    adapter: source(),
    defaultValue: false,
  });
}

/**
 * Modules are switched on per tenant to match the subscription (ADR-001).
 * These are permanent entitlement flags, not release flags: no expiry.
 */
export const moduleFlags = {
  cellar: flag<boolean, TenantEntities>({
    key: "module-cellar",
    description: "Cellar module (entitlement)",
    adapter: source(),
    defaultValue: true,
  }),
  bar: flag<boolean, TenantEntities>({
    key: "module-bar",
    description: "Bar module (entitlement)",
    adapter: source(),
    defaultValue: false,
  }),
  cocktails: flag<boolean, TenantEntities>({
    key: "module-cocktails",
    description: "Cocktails module (entitlement)",
    adapter: source(),
    defaultValue: false,
  }),
};

export type Module = keyof typeof moduleFlags;

/**
 * Operations switches: permanent, global (not per restaurant), turned on or off on Vercel without a deploy.
 */
export const opsFlags = {
  /**
   * Browser events go to Sentry through the app's /sentry-tunnel route, out of reach of ad blockers, at the cost
   * of a function call per send. Off: the browser sends to Sentry directly. Read by `sentryTransport`.
   */
  sentryTunnel: flag<boolean, undefined>({
    key: "sentry-tunnel",
    description: "Send browser events to Sentry through the app (/sentry-tunnel) instead of directly (operations)",
    adapter: source<undefined>(),
    defaultValue: false,
  }),
};

export function moduleEnabled(ctx: Pick<TenantCtx, "tenantId">, module: Module): Promise<boolean> {
  return moduleFlags[module].run({ identify: { tenant: { id: ctx.tenantId } } });
}
