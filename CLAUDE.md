@AGENTS.md

# CavePro

Wine-cellar management for restaurants. Multi-tenant: one Better Auth organization = one restaurant = one tenant.
Jonathan (founder) reviews behaviour on Vercel previews and never reads code; Bastien reviews the paths in `.github/CODEOWNERS`.

## Tooling

- `mise` provides Node, pnpm, neonctl and the Vercel CLI (`mise.toml`) and loads `.env.local`. Copy `.env.example` to start.
- Nx monorepo on pnpm workspaces. `pnpm affected` before every push; `pnpm check` runs everything.
- Local dev runs on a personal, anonymised Neon branch from `pnpm db:branch` (no local Postgres). `pnpm test:isolation` and `pnpm db:seed` migrate and write to it.
- `pnpm db:generate` after any change in `packages/db/src/schema/`; `pnpm auth:generate` after any change in `packages/auth/src/auth-options.ts`.

## Parallel work (git worktrees)

- One piece of work = one worktree = one branch = one PR. Start it with `/new-feature <what>`, which creates
  `.claude/worktrees/<slug>` on `<type>/<slug>` from `origin/main`, copies `.env.local`, runs `mise trust` and
  `pnpm install`. Finish with `/new-feature finish` once the PR is merged.
- Never start unrelated work in a checkout that already has changes: open another worktree. Subagents that edit
  code run with `isolation: "worktree"`.
- Worktrees share the git hooks and the pnpm store. By default they also share your Neon branch: work that changes
  the schema or migrates gets its own (`pnpm db:branch --name dev-<user>-<slug>`), deleted on finish.
- Only one `pnpm dev` per port: for a second one, set `PORT`, `BACKOFFICE_PORT` and `BETTER_AUTH_URL` in that worktree's `.env.local`.
- `claude -w <name>` also works. `.worktreeinclude` copies `.env.local`, but the branch is named `worktree-<name>`:
  rename it to `<type>/<slug>` before the first commit.

## Layout

- `apps/web` tenant app; `apps/backoffice` CavePro super-admin (own domain, MFA required).
- `packages/domain-cellar|bar|cocktails` bounded contexts: `src/commands/` (state changes), `src/queries/` (read models).
- `packages/cellar-public` the cellar's only entry point for other modules.
- `packages/platform` `command()`, `can()`, roles, branded units, flags, rate limits, env, Sentry tags.
- `packages/auth` Better Auth, `requireSession()`, `requireCaveProAdmin()`; `packages/db` Drizzle schema, client, migrations.
- `packages/i18n` messages (`messages/fr.json`), formats, `formatVolume`; `packages/ui` shadcn components and tokens.
- `packages/tools` Nx generators; `infra/` OpenTofu; `docs/adr/` architecture decisions.

## Rules

- Next.js 16 App Router with Cache Components; leave rendering dynamic; no `use cache` without a measured need.
- Every query and command is scoped by `ctx.tenantId`; authorization only through the command's `permission` / `can()`.
- Mutations: server action → `requireSession()` → `moduleEnabled()` → domain command (Zod in, permission, transaction).
- Migrations are expand/contract only and pass Squawk (`pnpm db:lint`); destructive steps need Bastien's review.
- Tailwind v4 CSS-first (`@theme` in `packages/ui/src/styles/globals.css`); no hex codes or one-off pixel values.
- `packages/ui/src/components` is changed only by the shadcn CLI (`pnpm ui:add <name>`).
- Commits: atomic Conventional Commits with a plain-French summary and body, through `/commit`; never on `main`.
- Every PR has a plain-French description with a 3–5 step test checklist and screenshots (`.github/pull_request_template.md`).
- Release flags: `defineReleaseFlag` with an owner and an expiry, off by default. Never put schema changes or tenant isolation behind a flag.
- Never log personal data. Tag Sentry with `tagContext()` (`tenant_id`, `user_role`), never names or emails.
- UI copy is French and lives in `packages/i18n/messages/fr.json`.
