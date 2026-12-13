# Architecture decisions

Source of truth: the "CavePro architecture" document. Only the ADRs below are applied in this repository;
the others (002–008, 010, 011, 013, 014, 017) are not yet, and code that depends on them is left out.

| ADR | Decision | Where it lives |
| --- | --- | --- |
| [001](001-modular-monolith.md) | Modular monolith on Nx, web + backoffice, module flags per tenant | `nx.json`, package tags, `eslint.config.mjs`, `packages/platform/src/flags.ts` |
| [009](009-ai-development-harness.md) | AI harness: generators, CI gates, PR branches, agent branch, plain-language report | `packages/tools`, `.github/workflows/`, `AGENTS.md` |
| [012](012-lightweight-ddd.md) | Bounded contexts, commands, branded types, no repositories | `packages/domain-*`, `packages/platform/src/command.ts`, `units.ts` |
| [015](015-i18n-next-intl.md) | next-intl, French first, typed keys, `formatVolume` | `packages/i18n` |
| [016](016-security-baseline.md) | Bot protection, rate limits, Renovate, security scans | `apps/*/app/api/auth`, `infra/firewall.tf`, `renovate.json`, `security-scan.yml` |

[Glossary](glossary.md): the French and English names used in code, UI and conversations.

## Deferred because they depend on ADRs not applied

- Row-level security, `withTenantTx`, database roles and the RLS coverage gate (ADR-002). Tenant isolation is
  enforced in code (every command and query filters on `tenantId`) and checked by `pnpm test:isolation`.
- Audit log and outbox events in `command()` (ADR-008, ADR-003).
- Extraction evaluation gate (ADR-007).
- OpenTofu state, providers and Vercel/Neon projects as code (ADR-011): `infra/firewall.tf` is written but not applied by CI.
- Sites (several premises per restaurant, ADR-002): the time zone is the restaurant's.
