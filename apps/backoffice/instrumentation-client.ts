import * as Sentry from "@sentry/nextjs";
import { sentryTransport } from "@cavepro/platform/sentry-transport";
import { initBotId } from "botid/client/core";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  transport: sentryTransport,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
  initialScope: { tags: { git_branch: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF ?? "local" } },
  tracesSampleRate: 1.0,
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
  integrations: [Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] })],
});

initBotId({ protect: [{ path: "/api/auth/sign-in/email", method: "POST" }] });

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
