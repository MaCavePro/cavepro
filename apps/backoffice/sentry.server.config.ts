import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.VERCEL_ENV ?? "development",
  initialScope: { tags: { git_branch: process.env.VERCEL_GIT_COMMIT_REF ?? "local" } },
  release: process.env.VERCEL_GIT_COMMIT_SHA,
  tracesSampleRate: process.env.VERCEL_ENV === "production" ? 0.2 : 1.0,
  // Never send personal data: tag events with tenant_id / user_role instead.
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
  integrations: [Sentry.serveTunnelIntegration(), Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
});
