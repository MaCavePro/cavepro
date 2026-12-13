import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import { workspacePackages } from "./workspace-packages.generated";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

/** CavePro super-admin app (ADR-001): its own Vercel project and domain, French only. */
const nextConfig: NextConfig = {
  cacheComponents: true,
  // Workspace packages ship TypeScript sources; the list is kept in sync by `pnpm sync`.
  transpilePackages: workspacePackages,
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default withSentryConfig(withNextIntl(nextConfig), {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_BACKOFFICE_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
});
