// Forwards browser events to Sentry, without the request's cookies, when the `sentry-tunnel` flag is on
// (packages/platform/src/sentry-transport.ts): ad blockers can't drop them on the app's own domain. It only accepts
// envelopes for the DSN of this app's server SDK.
export { POST } from "@sentry/nextjs/tunnel";
