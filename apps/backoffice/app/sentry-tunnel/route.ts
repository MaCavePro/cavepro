// Sentry's managed tunnel: the browser SDK (`tunnel: true`) sends its events to this app instead of Sentry, so ad
// blockers can't drop them, and this route forwards them to Sentry without the request's cookies. withSentryConfig
// rewrites envelope requests here; it only accepts the DSN of this app's server SDK (serveTunnelIntegration).
export { POST } from "@sentry/nextjs/tunnel";
