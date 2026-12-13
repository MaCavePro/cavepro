import * as Sentry from "@sentry/nextjs";
import type { TenantCtx } from "./context";

/** Tag the current scope with tenant and role, never names or emails. */
export function tagContext(ctx: TenantCtx) {
  Sentry.setTag("tenant_id", ctx.tenantId);
  Sentry.setTag("user_role", ctx.roles.join(","));
  Sentry.setTag("request_id", ctx.requestId);
  Sentry.setUser({ id: ctx.userId });
}
