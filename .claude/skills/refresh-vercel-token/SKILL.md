---
name: refresh-vercel-token
description: Create or renew the Vercel tokens VERCEL_WEB_TOKEN and VERCEL_BACKOFFICE_TOKEN (secrets) with the VERCEL_ORG_ID, VERCEL_WEB_PROJECT_ID and VERCEL_BACKOFFICE_PROJECT_ID variables, which CI uses to point a pull request's Vercel previews at its database branch. Use when asked to set up, refresh or rotate a Vercel token, when one is about to expire, when a Vercel project or the team changes, or when the step "Point the Vercel preview at this branch" (workflows Web and Backoffice) fails with 403, invalid token, expired, Not authorized or a missing VERCEL_* setting.
allowed-tools: Bash(gh secret list:*), Bash(gh variable list:*), Bash(gh run list:*), Bash(gh run view:*), Bash(gh run rerun:*), Bash(gh pr list:*), Bash(vercel whoami:*), Bash(vercel tokens list:*)
---

# Renew the Vercel tokens used by CI

Human documentation: `docs/setup/vercel-ci-token.md`. Speak to the user in plain French. They may not be technical.

CavePro has two Vercel projects, **web** and **backoffice**. Each has its own token, limited to that project:
`VERCEL_WEB_TOKEN` and `VERCEL_BACKOFFICE_TOKEN`, next to the variables `VERCEL_ORG_ID`, `VERCEL_WEB_PROJECT_ID` and
`VERCEL_BACKOFFICE_PROJECT_ID`. The old single secret `VERCEL_TOKEN` is no longer used.

## The one rule

**A token must never appear in your context or in any output.** Create it only with
`node scripts/vercel-ci-token.mjs`, which passes it from Vercel to `gh secret set` in memory and never prints it.
Never run `vercel tokens create` or call the tokens API yourself, never ask the user to paste a token into the
conversation, and never read environment variable values with the Vercel MCP tools. If a token is ever shown, tell
the user it is exposed: create a new one and revoke the shown one.

## 1. Diagnose (when a check failed)

```sh
gh run list -R MaCavePro/cavepro --workflow web.yml --limit 5         # or backoffice.yml
gh run view <id> -R MaCavePro/cavepro --log-failed
```

Only a failure in the step **Point the Vercel preview at this branch** is for this skill. The workflow (Web or
Backoffice) tells which app; its error names the setting at fault (a missing secret, an id in the wrong format) or the project Vercel refused (403, `invalid token`,
`expired`, `Not authorized`): renew only that app's token. Anything else (Neon, migrations, tests): report what the
log says and stop. A Neon error belongs to `/refresh-neon-key`.

## 2. Prerequisites

1. `vercel whoami`: the user is signed in to the Vercel CLI (otherwise ask them to run `! vercel login`). They must
   be able to manage both projects in the team.
2. Ask for the **Team ID** (`team_…`, Vercel → team → Settings → General) and the **Project ID** of each app to renew
   (`prj_…`, Vercel → project → Settings → General). `gh variable list -R MaCavePro/cavepro` shows the current
   ones: if they are still right, reuse them and say so. A team **slug** (such as `perrso-sre-64b2`) is not an id.
3. Tell the user what you are about to do: for each app, create a Vercel token named `github-ci-<app>`, limited to
   that project and valid one year, store it in `VERCEL_<APP>_TOKEN`, and set the variables. Wait for their go-ahead.

## 3. Create and store

Once per app:

```sh
node scripts/vercel-ci-token.mjs --app web --team <team_…> --project <prj_…>
node scripts/vercel-ci-token.mjs --app backoffice --team <team_…> --project <prj_…>
```

Each prints only the token name, id and expiry date. If one fails, report its message. When it says GitHub refused
the secret, the new token is unused: ask before revoking it with the command it prints. Do not retry another way.

## 4. Verify

1. `gh secret list -R MaCavePro/cavepro` and `gh variable list -R MaCavePro/cavepro`: the renewed secrets updated a
   few minutes ago, and the variables have the ids the user gave.
2. If a pull request that changes the database is open, re-run its latest Web and Backoffice runs (`gh run rerun <id>
   --failed -R MaCavePro/cavepro`) and check that the step **Point the Vercel preview at this branch** passes. Otherwise say
   the tokens will be used by the next such pull request.
3. Older tokens: `vercel tokens list`. If older `github-ci-web`, `github-ci-backoffice` or `github-ci` tokens exist,
   ask whether to revoke them. Only after the check above, and with their go-ahead, give them
   `vercel tokens revoke <id>` to run, or run it yourself if they ask. If the secret `VERCEL_TOKEN` still exists,
   suggest deleting it (`gh secret delete VERCEL_TOKEN -R MaCavePro/cavepro`): nothing uses it any more.
4. Tell the user in one or two sentences what changed, and give the expiry dates with a suggestion to set a reminder
   two weeks before.
