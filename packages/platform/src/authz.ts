import type { TenantCtx } from "./context";
import { roles, type Action, type Resource, type Role } from "./permissions";

/**
 * The single authorization check. Pure and provider-independent: it only knows our role table.
 */
export function can<R extends Resource>(
  ctx: Pick<TenantCtx, "roles">,
  action: Action<R>,
  resource: R,
): boolean {
  return ctx.roles.some((name) => {
    const role = roles[name];
    if (!role) return false;
    const request = { [resource]: [action] } as Parameters<typeof role.authorize>[0];
    return role.authorize(request).success;
  });
}

export class ForbiddenError extends Error {
  constructor(readonly reason: string) {
    super(`Forbidden: ${reason}`);
    this.name = "ForbiddenError";
  }
}

export function assertCan<R extends Resource>(
  ctx: Pick<TenantCtx, "roles">,
  action: Action<R>,
  resource: R,
): void {
  if (!can(ctx, action, resource)) throw new ForbiddenError(`${action} on ${resource}`);
}

export function parseRoles(value: string): Role[] {
  return value
    .split(",")
    .map((r) => r.trim())
    .filter((r): r is Role => r in roles);
}
