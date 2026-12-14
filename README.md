# CavePro

Wine-cellar management for restaurants. Nx monorepo: Next.js 16 apps on Vercel (`cdg1`), Neon Postgres + Drizzle,
Better Auth, next-intl, Tailwind v4 + shadcn/ui. Architecture decisions: [docs/adr](docs/adr/README.md).

## Setup

On Windows 10/11, follow [docs/setup/windows.md](docs/setup/windows.md) (French, step by step): UniGetUI installs
everything from [docs/setup/cavepro.ubundle](docs/setup/cavepro.ubundle). On macOS or Linux, install mise, then:

```sh
mise install                  # Node 26, pnpm 12, Vercel CLI, Neon CLI (neonctl)
pnpm install
neonctl auth                  # once
pnpm db:branch                # your own anonymised Neon branch dev-<user>; writes .env.local (set NEON_PROJECT_ID first)
pnpm db:migrate && pnpm db:seed
pnpm dev                      # web on :3000, backoffice on :3001
```

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Both apps locally |
| `pnpm db:branch [--reset]` | Create, reuse or reset your personal Neon branch and point `.env.local` at it |
| `pnpm affected` | Lint, types and tests of the projects changed since `main` |
| `pnpm check` | Lint, types, tests and migration lint for everything |
| `pnpm test:isolation` | Tenant-isolation suite against `DATABASE_URL` (a dev branch, never main) |
| `pnpm test:e2e` | Playwright on desktop, tablet and mobile |
| `pnpm db:generate` / `db:migrate` / `db:seed` / `db:lint` | Migrations from `packages/db/src/schema`, apply, demo data, Squawk |
| `pnpm auth:generate` | Regenerate the auth tables after changing `packages/auth/src/auth-options.ts` |
| `pnpm g:table` / `g:command` / `g:module` | Scaffold following the golden paths in [AGENTS.md](AGENTS.md) |
| `pnpm sync` | Regenerate files kept in sync by Nx (CI fails if they drift) |

## One-time service setup

- **Vercel**: two projects from this repo, `cavepro-web` (root `apps/web`) and `cavepro-backoffice` (root `apps/backoffice`,
  its own domain). Set `BETTER_AUTH_SECRET` (one per project), `BETTER_AUTH_URL` (Production only: previews use their own address), `DATABASE_URL` per environment (Preview: the Neon branch `preview`,
  which CI keeps migrated and seeded; pull requests that change the database get their own branch); enable Bot Protection
  and BotID; create the module flags `module-cellar`, `module-bar`, `module-cocktails`. Add Jonathan to the team.
- **GitHub**: secrets `NEON_API_KEY` ([how to create and renew it](docs/setup/neon-ci-key.md)), `CLAUDE_CODE_OAUTH_TOKEN` ([how to create and renew it](docs/setup/claude-ci-token.md)),
  `VERCEL_WEB_TOKEN`, `VERCEL_BACKOFFICE_TOKEN`, `VERCEL_WEB_BYPASS_SECRET` and `VERCEL_BACKOFFICE_BYPASS_SECRET` ([how to create and renew them](docs/setup/vercel-ci-token.md)),
  `PREVIEW_BETTER_AUTH_SECRET`, `SEED_PASSWORD`; variables `NEON_PROJECT_ID`, `VERCEL_ORG_ID` (the Team ID, `team_…`), `VERCEL_WEB_PROJECT_ID`,
  `VERCEL_BACKOFFICE_PROJECT_ID`.
  Label `security`. Protect `main`: require the checks **CI result**, **Web / Result** and **Backoffice / Result** (the other jobs are skipped when unaffected), CODEOWNERS review
  and one approval.
- **Sentry**: `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_BACKOFFICE_PROJECT`, `SENTRY_AUTH_TOKEN` on Vercel; DSNs per app.
- **Backoffice admins**: sign up on the web app, then set `role = 'admin'` on the user (Better Auth admin plugin);
  two-factor is enrolled on first backoffice sign-in.

Rules for contributors (human or AI): [AGENTS.md](AGENTS.md) and [CLAUDE.md](CLAUDE.md).
