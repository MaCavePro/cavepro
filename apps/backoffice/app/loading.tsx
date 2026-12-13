/**
 * Every page reads the session (request headers), so each segment streams behind this boundary
 * and navigations stay instant (Cache Components). Deterministic: no data, no text.
 */
export default function Loading() {
  return (
    <main aria-busy="true" className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 p-6">
      <div className="h-48 animate-pulse rounded-xl bg-muted" />
      <div className="h-64 animate-pulse rounded-xl bg-muted" />
    </main>
  );
}
