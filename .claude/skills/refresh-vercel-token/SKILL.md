---
name: refresh-vercel-token
description: Create or renew VERCEL_TOKEN (secret) with the VERCEL_ORG_ID and VERCEL_WEB_PROJECT_ID variables, which CI uses to point a pull request's Vercel preview at its database branch. Use when asked to set up, refresh or rotate the Vercel token, when it is about to expire, when the web project or Vercel team changes, or when the step "Point the Vercel preview at this branch" fails with 403, invalid token, expired or Not authorized.
allowed-tools: Bash(gh secret list:*), Bash(gh variable list:*), Bash(gh run list:*), Bash(gh run view:*), Bash(gh run rerun:*), Bash(gh pr list:*), Bash(vercel whoami:*), Bash(vercel tokens list:*)
---

# Renew the Vercel token used by CI

Human documentation: `docs/setup/vercel-ci-token.md`. Speak to the user in plain French. They may not be technical.

## The one rule

**The token must never appear in your context or in any output.** Create it only with
`node scripts/vercel-ci-token.mjs`, which passes it from Vercel to `gh secret set` in memory and never prints it.
Never run `vercel tokens create` or call the tokens API yourself, never ask the user to paste a token into the
conversation, and never read environment variable values with the Vercel MCP tools. If a token is ever shown, tell
the user it is exposed: create a new one and revoke the shown one.

## 1. Diagnose (when a check failed)

```sh
gh run list -R MaCavePro/cavepro --workflow ci.yml --limit 5
gh run view <id> -R MaCavePro/cavepro --log-failed
```

Only a failure in the step **Point the Vercel preview at this branch** with 403, `invalid token`, `expired` or
`Not authorized` is a token problem. Anything else (Neon, migrations, tests): report what the log says and stop. A
Neon error belongs to `/refresh-neon-key`.

## 2. Prerequisites

1. `vercel whoami`: the user is signed in to the Vercel CLI (otherwise ask them to run `! vercel login`). They must
   be able to manage the web project in the team.
2. Ask for the **Team ID** (`team_…`, Vercel → team → Settings → General) and the web app's **Project ID**
   (`prj_…`, Vercel → web project → Settings → General). `gh variable list -R MaCavePro/cavepro` shows the current
   ones: if they are still right, reuse them and say so.
3. Tell the user what you are about to do: create a Vercel token named `github-ci`, limited to the web project and
   valid one year, store it in the GitHub secret `VERCEL_TOKEN`, and set the two variables. Wait for their go-ahead.

## 3. Create and store

```sh
node scripts/vercel-ci-token.mjs --team <team_…> --project <prj_…>
```

It prints only the token name, id and expiry date. If it fails, report its message. When it says GitHub refused the
secret, the new token is unused: ask before revoking it with the command it prints. Do not retry another way.

## 4. Verify

1. `gh secret list -R MaCavePro/cavepro` and `gh variable list -R MaCavePro/cavepro`: `VERCEL_TOKEN` updated a few
   minutes ago, and both variables have the ids the user gave.
2. If a pull request that changes the database is open, re-run its latest CI run (`gh run rerun <id> --failed
   -R MaCavePro/cavepro`) and check that the step **Point the Vercel preview at this branch** passes. Otherwise say
   the token will be used by the next such pull request.
3. Older tokens: `vercel tokens list`. If an older `github-ci` token exists, ask whether to revoke it. Only after the
   check above, and with their go-ahead, give them `vercel tokens revoke <id>` to run, or run it yourself if they ask.
4. Tell the user in one or two sentences what changed, and give the expiry date with a suggestion to set a reminder
   two weeks before.
