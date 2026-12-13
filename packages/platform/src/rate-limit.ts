import { checkRateLimit } from "@vercel/firewall";

export class RateLimitedError extends Error {
  constructor(readonly ruleId: string) {
    super(`Rate limited: ${ruleId}`);
    this.name = "RateLimitedError";
  }
}

/**
 * Per-user limit on a costly route (ADR-016), keyed by user id instead of IP.
 * The rule id must exist in the Vercel firewall (infra/firewall.tf) as a @vercel/firewall rule.
 * Outside Vercel (local dev, tests) the check is skipped.
 */
export async function assertRateLimit(ruleId: string, userId: string): Promise<void> {
  if (!process.env.VERCEL) return;
  const { rateLimited } = await checkRateLimit(ruleId, { rateLimitKey: userId, timeout: 1000 });
  if (rateLimited) throw new RateLimitedError(ruleId);
}
