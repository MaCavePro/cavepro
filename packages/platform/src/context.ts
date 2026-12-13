import type { Role } from "./permissions";

export type Locale = "fr";

/** Who is acting, in which restaurant, and how to present things to them. Passed into every command. */
export type TenantCtx = {
  userId: string;
  tenantId: string;
  roles: Role[];
  locale: Locale;
  /** IANA zone of the restaurant, never the browser's (ADR-015). */
  timeZone: string;
  requestId: string;
};
