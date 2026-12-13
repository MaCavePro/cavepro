# ADR-001 — Modular monolith, no microfrontends
Decision. Two Next.js apps in an Nx monorepo: web (tenant-facing, all modules as routes) and backoffice (super-admin). Modules (cellar, bar, cocktails) are separate domain packages. Nx enforce-module-boundaries tags (scope:cellar, scope:bar, …) block imports of another module's internals in CI. Modules are switched on per tenant with Vercel feature flags, matching the subscription.
Why not microfrontends. They solve team scaling: independent teams shipping independently. CavePro has one developer plus AI, and the modules share a core domain (the bar consumes cellar stock; cocktail ROI needs ingredient costs). Vertical microfrontends turn navigation between zones into a full page load, and staff move between cellar and bar constantly.
Rules for code.
- Domain logic lives in plain TypeScript packages (Zod in, Drizzle out). Server actions and route handlers are thin adapters.

- Tests (Vitest + Neon branch) target the domain packages directly.

- Backoffice runs on its own domain, requires MFA, and uses the only DB role allowed to bypass RLS.

Revisit when a module needs an independent release cadence or a separate team owns it.
Implementation. Each Nx project carries two tags: a type (app, domain, ui, shared) and a scope (cellar, bar, cocktails, platform). The lint rule turns the boundaries into CI failures:

```
// eslint.config.mjs — @nx/enforce-module-boundaries
"depConstraints": [
  { "sourceTag": "type:app",    "onlyDependOnLibsWithTags": ["type:domain", "type:ui", "type:shared"] },
  { "sourceTag": "type:domain", "onlyDependOnLibsWithTags": ["type:domain", "type:shared"] },
  { "sourceTag": "type:ui",     "onlyDependOnLibsWithTags": ["type:ui", "type:shared"] },
  { "sourceTag": "scope:bar",   "onlyDependOnLibsWithTags": ["scope:bar", "scope:cellar-public", "scope:platform"] },
  { "sourceTag": "scope:cellar","onlyDependOnLibsWithTags": ["scope:cellar", "scope:platform"] }
]
```
The bar reads stock only through the cellar's public entry point (scope:cellar-public, re-exporting commands and read models), never its tables. A server action is three lines: authenticate, check the module flag, call the command.

```
// apps/web/app/(bar)/pour/actions.ts
'use server';
import { requireSession } from '@cavepro/platform/auth';
import { moduleEnabled } from '@cavepro/platform/flags';
import { recordMovement } from '@cavepro/domain-cellar';

export async function recordPour(input: unknown) {
  const ctx = await requireSession();                 // tenantId, siteId, userId, role
  if (!(await moduleEnabled(ctx, 'bar'))) throw new Forbidden('module_disabled');
  return recordMovement(ctx, input);                  // Zod-validated, audited, in withTenantTx
}
```
