# ADR-016 — Security baseline and dependency updates
Decision. Protect the edge with Vercel's own firewall, keep dependencies moving weekly through the normal PR flow, and scan the code periodically with Claude Security. All of it is configured as code and reviewed like any other change.
Edge.
- Vercel's managed Bot Protection ruleset is on (included in every plan).

- BotID guards sign-in, sign-up and password reset. Basic checks are included; Deep Analysis costs $1 per 1,000 checks on Pro and is switched on only if attacks get past the basic checks.

- WAF rate-limit rules on /api/auth/* by IP (fixed window, $0.50 per million allowed requests).

- BetterAuth's own limiter per account, stored in the database because serverless instances share no memory.

- Per-user limits on costly routes (upload URLs, feedback) with Vercel's Rate Limiting SDK, keyed by user ID.

The firewall configuration lives in OpenTofu (vercel_firewall_config), so rule changes are reviewed and covered by nightly drift detection (ADR-011).
Dependencies. Renovate opens grouped PRs once a week, and they go through the same CI gates, preview deployment and Neon branch as any change. Non-major dev dependencies merge automatically when green. Runtime dependencies wait for a human approval, and each major version gets its own PR. A three-day minimum release age keeps a hijacked package version, which is usually pulled within hours, out of the repo. Security advisories skip the schedule. Infrastructure providers, including the exactly pinned Neon provider, are never merged automatically.
Code scanning. A Claude Security scan runs monthly and before major releases, plus on changes to authentication, RLS policies or the upload path. Findings become GitHub issues labelled security and are fixed through normal PRs.
Implementation — Renovate.

```
// renovate.json
{
  "extends": ["config:recommended"],
  "timezone": "Europe/Paris",
  "schedule": ["before 6am on monday"],
  "minimumReleaseAge": "3 days",
  "lockFileMaintenance": { "enabled": true },
  "vulnerabilityAlerts": { "schedule": ["at any time"] },
  "packageRules": [
    { "matchDepTypes": ["devDependencies"], "matchUpdateTypes": ["minor", "patch"],
      "groupName": "dev dependencies (non-major)", "automerge": true },
    { "matchDepTypes": ["dependencies"], "matchUpdateTypes": ["minor", "patch"],
      "groupName": "runtime dependencies (non-major)" },
    { "matchManagers": ["terraform"], "groupName": "infra providers", "automerge": false }
  ]
}
```
Implementation — auth protection.

```
// packages/auth/src/auth.ts
export const auth = betterAuth({
  rateLimit: {
    enabled: true,
    storage: 'database',
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/sign-up/email': { window: 3600, max: 10 },
    },
  },
  // ...
});

// apps/web/instrumentation-client.ts
initBotId({ protect: [
  { path: '/api/auth/sign-in/email', method: 'POST' },
  { path: '/api/auth/sign-up/email', method: 'POST' },
] });
// server side, in the auth route handler: const { isBot } = await checkBotId(); if (isBot) return 403
```

```
# infra/firewall.tf (illustrative; check the provider's schema)
resource "vercel_firewall_config" "web" {
  project_id = vercel_project.web.id
  managed_rulesets { bot_protection { active = true, action = "challenge" } }
  rules {
    rule {
      name            = "auth rate limit"
      condition_group = [{ conditions = [{ type = "path", op = "pre", value = "/api/auth/" }] }]
      action = { action = "rate_limit",
                 rate_limit = { algo = "fixed_window", window = 60, limit = 20, keys = ["ip"], action = "deny" } }
    }
  }
}
```
