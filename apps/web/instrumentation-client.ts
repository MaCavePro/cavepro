import * as Sentry from "@sentry/nextjs";
import { sentryTransport } from "@cavepro/platform/sentry-transport";
import { initBotId } from "botid/client/core";
import { BOTID_PROTECTED_AUTH_PATHS } from "./lib/botid";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  transport: sentryTransport,
  environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? "development",
  initialScope: { tags: { git_branch: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_REF ?? "local" } },
  tracesSampleRate: process.env.NEXT_PUBLIC_VERCEL_ENV === "production" ? 0.2 : 1.0,
  dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
  integrations: [
    Sentry.replayIntegration({ maskAllText: true, blockAllMedia: true }),
    Sentry.consoleLoggingIntegration({ levels: ["warn", "error"] }),
  ],
  replaysSessionSampleRate: 0,
  replaysOnErrorSampleRate: 1.0,
});

// ADR-016: attach BotID challenges to the auth endpoints checked in app/api/auth/[...all]/route.ts.
initBotId({ protect: BOTID_PROTECTED_AUTH_PATHS.map((path) => ({ path, method: "POST" as const })) });

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
