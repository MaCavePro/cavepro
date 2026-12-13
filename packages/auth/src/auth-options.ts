import { ac, roles } from "@cavepro/platform/permissions";
import type { BetterAuthOptions } from "better-auth";
import { admin, organization, twoFactor } from "better-auth/plugins";

/**
 * Options shared by both apps' runtime auth and the schema generator (auth-schema.config.ts).
 * Anything that changes the database schema goes here; run `pnpm auth:generate` after editing.
 */
export const authOptions = {
  appName: "CavePro",
  emailAndPassword: { enabled: true },
  user: {
    additionalFields: {
      // ADR-015: locale comes from the profile, then the tenant default, then "fr".
      locale: { type: "string", required: false, input: true },
    },
  },
  // ADR-016: per-account limiter, stored in Postgres because serverless instances share no memory.
  rateLimit: {
    enabled: true,
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 3600, max: 10 },
      "/request-password-reset": { window: 3600, max: 5 },
      "/two-factor/verify-totp": { window: 60, max: 5 },
    },
  },
  plugins: [
    // One organization = one restaurant = one tenant.
    organization({
      ac,
      roles,
      creatorRole: "owner",
      schema: {
        organization: {
          additionalFields: {
            locale: { type: "string", required: false, defaultValue: "fr", input: true },
            timeZone: { type: "string", required: false, defaultValue: "Europe/Paris", input: true },
          },
        },
      },
    }),
    // ADR-001: the backoffice requires MFA and a CavePro admin role.
    twoFactor(),
    admin(),
  ],
} satisfies BetterAuthOptions;
