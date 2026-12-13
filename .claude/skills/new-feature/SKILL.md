---
name: new-feature
description: Start a new piece of work (feature, fix, docs, chore) in its own git worktree on its own branch, ready to run in parallel with other work, and clean it up when the pull request is merged. Use when the user asks to start, begin or work on something new ("nouvelle fonctionnalité", "corrige …", "en parallèle"), when another change is already in progress in the current checkout, or when asked to finish or clean up a worktree.
argument-hint: "<what to build, in a few words> | finish"
---

# Start (or finish) a piece of work in its own worktree

Each piece of work gets its own **worktree**: a second folder of the same repository, on its own branch, under
`.claude/worktrees/<slug>/`. Several Claude Code sessions can then work at the same time without touching each other's
files. Speak to the user in plain French; they may not be technical.

Request: $ARGUMENTS. If it is `finish` (or "terminer", "nettoyer"), go to **Finish**.

## Start

### 1. Name it

From the request, choose a Conventional Commits type (`feat`, `fix`, `docs`, `refactor`, `chore`, `ci`, `build`,
`test`, `perf`) and a short French slug of 2 to 4 words: lowercase, no accents, words joined by `-`
(`prix-de-vente`). The branch is `<type>/<slug>`, the folder `.claude/worktrees/<slug>`. Ask only if the request
is too vague to name.

### 2. Create the worktree from the latest main

Run from the main checkout (`git rev-parse --show-toplevel` of the first worktree in `git worktree list`):

```sh
git fetch origin main
git worktree add .claude/worktrees/<slug> -b <type>/<slug> origin/main
```

If the branch already exists, reuse it (`git worktree add .claude/worktrees/<slug> <type>/<slug>`) and say so.
Then enter it with the EnterWorktree tool (`path` = the new folder), so every later command runs there.

### 3. Prepare it

Inside the worktree:

1. Copy the main checkout's `.env.local` (`cp <main>/.env.local .env.local`). Without it nothing starts.
2. `mise trust`, then `pnpm install --frozen-lockfile`. The pnpm store is shared, so this is fast. It also
   reinstalls the git hooks, which every worktree shares.
3. **Database.** By default the worktree uses the same personal Neon branch as the main checkout. If the work will
   change the schema (`packages/db/src/schema/`) or migrate, give it its own branch so it cannot break the others:
   `pnpm db:branch --name dev-<user>-<slug>` (`<user>` as in the existing `dev-…` branch, lowercase `a-z0-9-` only),
   then `pnpm db:seed`. This rewrites only this worktree's `.env.local`.
4. **Ports**, only if a dev server will run here while another runs elsewhere. Pick the next free pair (3010/3011,
   3020/3021…) and set in this worktree's `.env.local`: `PORT=<web>`, `BACKOFFICE_PORT=<web+1>`,
   `BETTER_AUTH_URL=http://localhost:<web>`.

### 4. Hand over

Tell the user in two or three plain sentences: the branch name, where the work happens, whether it has its own
database copy or port, and that `/commit` saves the work. Then do the work, commit with `/commit`, and open the pull
request when the user asks, following `.github/pull_request_template.md`.

## Finish

Do this once the pull request is merged or abandoned, from the main checkout:

1. `git worktree list`, and pick the worktree with the user if there are several.
2. In the worktree, `git status`. If there are uncommitted changes or commits not on GitHub
   (`git log origin/<branch>..HEAD`), list them and stop: the user decides.
3. If the worktree had its own Neon branch (`dev-<user>-<slug>` in its `.env.local`), delete it:
   `neonctl branches delete dev-<user>-<slug> --project-id <NEON_PROJECT_ID>`. Never delete `main`, `agent-nightly`,
   `pr-*`, or the user's own `dev-<user>` branch.
4. Leave the worktree (ExitWorktree, `keep`), then `git worktree remove .claude/worktrees/<slug>`.
5. If the pull request is merged, delete the local branch (`git branch -d <type>/<slug>`), then
   `git switch main && git pull`.
6. Say in one sentence what was cleaned up.

## Rules

- Never work on `main`, and never put two unrelated changes in one worktree. A new idea gets a new `/new-feature`.
- Never copy or print `.env.local` anywhere other than the new worktree.
- Worktrees branch from `origin/main`, not from the current branch, unless the user asks to build on unmerged work.
  Then use `git worktree add … -b <type>/<slug> <base-branch>` and say the pull request depends on the other one.
