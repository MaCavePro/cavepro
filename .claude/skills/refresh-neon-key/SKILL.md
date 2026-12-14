---
name: refresh-neon-key
description: Create or renew NEON_API_KEY (secret) and NEON_PROJECT_ID (variable), which CI's database jobs (ci.yml, web.yml, backoffice.yml), pr-closed and agent-branch use to manage Neon branches. Use when asked to set up, refresh or rotate the Neon key, after moving the Neon project to another organization, or when a Neon CI step fails with 401, Unauthorized, invalid API key or "Cannot run interactive auth in CI".
allowed-tools: Bash(gh secret list:*), Bash(gh variable list:*), Bash(gh run list:*), Bash(gh run view:*), Bash(gh run rerun:*), Bash(gh pr list:*), Bash(neonctl projects list:*), Bash(neonctl projects get:*), Bash(neonctl api-keys list:*)
---

# Renew the Neon key used by CI

Human documentation: `docs/setup/neon-ci-key.md`. Speak to the user in plain French. They may not be technical.

## The one rule

**The key must never appear in your context or in any output.** Only ever create it inside a pipe that ends in
`gh secret set`, so stdout goes straight to GitHub. Never print it, never `echo` it, never store it in a file or
variable, and never ask the user to paste it into the conversation. If a key is ever shown, tell the user it is
exposed: create a new one and revoke the shown one.

## 1. Diagnose (when a check failed)

```sh
gh run list -R MaCavePro/cavepro --workflow ci.yml --limit 5
gh run view <id> -R MaCavePro/cavepro --log-failed
```

- `Cannot run interactive auth in CI`: the secret is empty. Create it below.
- `401`, `Unauthorized`, `invalid API key`: the key was revoked, or the project moved organization. Renew it below.
- Anything else (migration error, failing isolation test): not a key problem. Report what the log says and stop.

## 2. Prerequisites

1. `neonctl projects list`: the user must be signed in to Neon (otherwise ask them to run `! neonctl auth`), and the
   project must be listed. Confirm the project id with them; the current one is in `.env.local` (`NEON_PROJECT_ID`)
   and in `.mcp.json`.
2. They must be an admin of the Neon organization that owns the project, and an admin of `MaCavePro/cavepro`.
3. Tell them what you are about to do: create a project-scoped Neon key named `github-ci` and store it in the GitHub
   secret `NEON_API_KEY`, then set the variable `NEON_PROJECT_ID`. Wait for their go-ahead.

## 3. Create and store

Run exactly this, with the confirmed id (it must match `^[a-z0-9-]+$`). The key never leaves the pipe; neonctl's
notices go to stderr and are safe to show:

```sh
neonctl api-keys create --name github-ci --project-id <project-id> | tail -n 1 | gh secret set NEON_API_KEY -R MaCavePro/cavepro
gh variable set NEON_PROJECT_ID --body <project-id> -R MaCavePro/cavepro
```

If the first command fails (not an org admin, project not found), stop and explain. Do not retry in another way, and
do not fall back to a personal or organization-wide key without the user's explicit agreement.

## 4. Verify

1. `gh secret list -R MaCavePro/cavepro` and `gh variable list -R MaCavePro/cavepro`: `NEON_API_KEY` updated a few
   minutes ago, `NEON_PROJECT_ID` with the right id.
2. Re-run the latest `ci.yml` run of an open pull request that changes the database (its job "Branch, migrate,
   seed, isolation tests" ran) (`gh pr list -R MaCavePro/cavepro`, then
   `gh run rerun <id> -R MaCavePro/cavepro`). Wait for it and read the result. With no open pull request, say the key
   will be tested on the next one.
3. Older keys: `neonctl api-keys list --org-id <org>` (the org id is in `neonctl projects get <project-id> --output json`).
   If an older `github-ci` key exists, ask the user whether to revoke it. Only after the re-run passed, and with their
   go-ahead: `neonctl api-keys revoke <key-id> --org-id <org>`. Anything still using that key stops immediately.
4. Tell the user in one or two sentences what changed and whether the database check works again.
