import * as Sentry from "@sentry/nextjs";

/** The `<meta>` the root layouts render from the `sentry-tunnel` flag (opsFlags.sentryTunnel). */
export const SENTRY_TUNNEL_META = "sentry-tunnel";

/** The route that forwards browser events to Sentry: app/sentry-tunnel/route.ts in each app. */
const TUNNEL_PATH = "/sentry-tunnel";

function tunnelEnabled(): boolean {
  return document.querySelector(`meta[name="${SENTRY_TUNNEL_META}"]`)?.getAttribute("content") === "on";
}

/**
 * Browser transport that follows the `sentry-tunnel` flag on every send: through the app's tunnel when it is on,
 * straight to Sentry otherwise. The flag reaches the page as a streamed `<meta>`, which can land after the SDK
 * starts; anything sent before it goes straight to Sentry.
 */
type TransportOptions = Parameters<typeof Sentry.makeFetchTransport>[0];
type Transport = ReturnType<typeof Sentry.makeFetchTransport>;

export function sentryTransport(options: TransportOptions): Transport {
  const direct = Sentry.makeFetchTransport(options);
  const tunnelled = Sentry.makeFetchTransport({
    ...options,
    url: TUNNEL_PATH,
    // The tunnel route on Vercel is reached through a rewrite that matches this content type.
    headers: { ...options.headers, "Content-Type": "application/x-sentry-envelope" },
  });
  return {
    send: (envelope) => (tunnelEnabled() ? tunnelled : direct).send(envelope),
    flush: async (timeout) => (await Promise.all([direct.flush(timeout), tunnelled.flush(timeout)])).every(Boolean),
  };
}
