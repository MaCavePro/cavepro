import { parseRoles, type Locale, type TenantCtx } from "@cavepro/platform";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

const DEFAULT_LOCALE: Locale = "fr";
const DEFAULT_TIME_ZONE = "Europe/Paris";

function asLocale(value: unknown): Locale | undefined {
  return value === "fr" ? value : undefined;
}

/**
 * Reads the session and the active restaurant membership and builds the command context.
 * Reads request headers, so callers sit behind a <Suspense> boundary (Cache Components).
 */
export async function getSession(): Promise<TenantCtx | null> {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders });
  const tenantId = session?.session.activeOrganizationId;
  if (!session || !tenantId) return null;

  const [member, organization] = await Promise.all([
    auth.api.getActiveMember({ headers: requestHeaders }),
    auth.api.getFullOrganization({ headers: requestHeaders, query: { organizationId: tenantId } }),
  ]);
  if (!member || !organization) return null;

  return {
    userId: session.user.id,
    tenantId,
    roles: parseRoles(member.role),
    // ADR-015: profile → tenant default → fr.
    locale: asLocale(session.user.locale) ?? asLocale(organization.locale) ?? DEFAULT_LOCALE,
    timeZone: organization.timeZone ?? DEFAULT_TIME_ZONE,
    requestId: requestHeaders.get("x-vercel-id") ?? crypto.randomUUID(),
  };
}

export async function requireSession(): Promise<TenantCtx> {
  const ctx = await getSession();
  if (!ctx) redirect("/sign-in");
  return ctx;
}

/**
 * Backoffice gate (ADR-001): a CavePro admin with two-factor enabled.
 * Returns the admin's user id; redirects otherwise.
 */
export async function requireCaveProAdmin(): Promise<{ userId: string }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  if (!session.user.twoFactorEnabled) redirect("/setup-2fa");
  if (session.user.role !== "admin") redirect("/forbidden");
  return { userId: session.user.id };
}
