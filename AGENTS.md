<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# CavePro agent guide

Architecture lives in `docs/adr/` (start with `docs/adr/README.md`). Applied: ADR-001, 009, 012, 015, 016.
UI copy and the glossary are French; code, identifiers and message keys are English.

## Commands

Every task is an Nx target, so results are cached and `pnpm affected` runs only what changed.
Use these root scripts; do not call drizzle-kit, squawk, better-auth or shadcn directly.

| Need | Command |
| --- | --- |
| Check what you changed (before every push) | `pnpm affected` |
| Check everything | `pnpm check` |
| One project | `pnpm nx run <project>:<target>` (`pnpm projects` lists them) |
| New table | `pnpm g:table <plural_snake> --context=<schema file>` (default `inventory`) |
| New state change | `pnpm g:command <verb-noun> --project=domain-<x> --resource=<r> --action=<a>` (default project `domain-cellar`) |
| New module | `pnpm g:module <name>` |
| Local database (personal Neon branch, anonymised) | `pnpm db:branch` (`--reset` to start again from main) |
| Migration from schema changes | `pnpm db:generate` then `pnpm db:lint` |
| Apply migrations / demo data | `pnpm db:migrate` / `pnpm db:seed` (dev branch only) |
| Real restaurant (any database, production included) | `pnpm admin:create-restaurant --slug <slug> --name … [--locale fr] [--time-zone Europe/Paris]` |
| Real account in that restaurant | `pnpm admin:create-user --email … --name … --restaurant <slug> [--role owner\|sommelier\|server]`, password on stdin or typed hidden |
| Tenant isolation | `pnpm test:isolation` (migrates first; dev branch only) |
| Auth tables after editing auth-options | `pnpm auth:generate` |
| shadcn component | `pnpm ui:add <name>` |
| Generated files out of date | `pnpm sync` (CI runs `nx sync:check`) |
| Run the commit checks now / fix what they can | `pnpm hooks` / `pnpm hooks:fix` |

Add `--dry-run` to any `g:` command to preview its files. Generator defaults live in `nx.json` under `generators`.

## Golden paths

- **New table**: `pnpm g:table`, then `pnpm db:generate && pnpm db:lint`.
  Every table has `tenant_id` and indexes that start with it. Money is integer cents, volumes integer millilitres.
- **New state change**: `pnpm g:command`. A command is `command({ name, input: Zod, permission, run(tx, ctx, input) })`;
  every query inside filters on `ctx.tenantId`. Add a block to the package’s `tests/isolation.test.ts`.
- **New module**: `pnpm g:module`, add the package to the app’s `package.json`, `pnpm install`, then add its `scope:`
  constraint in `eslint.config.mjs` and its entitlement flag in `packages/platform/src/flags.ts`. `transpilePackages` updates itself.
- **Server action** (apps only): `requireSession()` → `moduleEnabled(ctx, "<module>")` → domain command. No logic in actions.
- **UI text**: add the key to `packages/i18n/messages/fr.json` (namespaced by context: `cellar.count.title`) and use
  `useTranslations` / `getTranslations`. Volumes go through `formatVolume`, amounts through the `eur` format.

## Forbidden (lint fails)

- Importing across module boundaries: the bar and cocktails reach the cellar only through `@cavepro/cellar-public`.
- `db.insert/update/delete/execute` or `tx.*` writes outside a domain package's `src/commands/`.
- `@neondatabase/serverless` outside `packages/db`; `drizzle-orm/neon-http` anywhere.
- Session-level `SET` in `sql` templates (use `SET LOCAL` in a transaction).
- `parseFloat` / `Number.parseFloat` (use `decimal.js`, see `packages/platform/src/units.ts`).
- Raw text in JSX inside `apps/` (use messages).
- Editing generated files by hand: `packages/db/src/schema/auth.ts` (`pnpm auth:generate`), `packages/db/migrations` (`pnpm db:generate`),
  `apps/*/workspace-packages.generated.ts` (`pnpm sync`), `packages/ui/src/components` (`pnpm ui:add`).

## Commits

Commit through the `commit` skill (`/commit`, `.claude/skills/commit/SKILL.md`): atomic Conventional Commits,
`<type>(<scope>): <résumé en français>`, with a plain-French body a non-technical reader understands. Never on `main`.
Git hooks (hk, `hk.pkl`, installed by `pnpm install`) check each commit: hygiene, secrets, ESLint on staged files,
Squawk on migrations, the message format; `git push` runs `pnpm affected`. When a hook fails, fix the cause;
never skip hooks with `HK=0` or `--no-verify`.

## Before opening a PR

`pnpm affected` (lint, types, tests and migration checks of what changed).
CI runs only what Nx says the change affects. `ci.yml` checks the repository and the shared packages, and, when a
database project (`db:migrate` or `test:isolation` target) is affected, the PR's own Neon branch (`pr-<number>`:
migrate, seed, `pnpm test:isolation`). Each app has its own workflow (`web.yml`, `backoffice.yml`, built on the
reusable `_app.yml` and the composite actions in `.github/actions/`): lint, types and tests in parallel, then the
build, when the app is affected; and its preview pointed at `pr-<number>`. Other previews use the shared `preview` branch. Playwright runs on every preview of each
app (`e2e-preview.yml` → reusable `_e2e.yml`, the app's `test:e2e` target). The AI reviewer posts a plain-French report for Jonathan; Bastien reviews CODEOWNERS paths.

It then migrates and seeds the PR's Neon branch (`pr-<number>`), runs `pnpm test:isolation`, and Playwright on the
Vercel preview. The AI reviewer posts a plain-French report for Jonathan; Bastien reviews CODEOWNERS paths.
The AI reviewer and the security scan run on a Claude subscription token (`CLAUDE_CODE_OAUTH_TOKEN`). When either
fails with an authentication error, use `/refresh-claude-token`.
When a Neon step fails with 401, an invalid key or "Cannot run interactive auth in CI", use `/refresh-neon-key`.
And when the step pointing the previews at their database fails with 403, an expired token or a missing `VERCEL_*` setting, use `/refresh-vercel-token`.

## MCP servers (`.mcp.json`, approved in `.claude/settings.json`)

| Server | Use it for | Access |
| --- | --- | --- |
| `next-devtools` | Errors with source-mapped stack traces, logs, routes, compiling a route, from the running `pnpm dev` (`nextjs_index`, then `nextjs_call` `get_errors`) | Read |
| `nx` | Project graph, a project's targets, generators and their options | Read |
| `context7` | Current docs for any library (Drizzle, Better Auth, next-intl, Zod…): check before writing code that uses one | Read |
| `neon` | Schema, branches, read-only SQL on project `macavepro-dev` | Read-only grant fixed in the URL |
| `vercel` | Deployments, build and runtime logs, runtime errors, flags | Read: write tools are denied in `.claude/settings.json`; new tools ask first |

Check `next-devtools` before reading log files. Vercel and Neon sign in once per person through `/mcp`.
Never ask for environment variable values: the Vercel tools that read them are denied.

## Database access for agents

Read-only, only on the nightly anonymised branch `agent-nightly`, as `agent_readonly`. Never on `main`, never on a PR branch.
