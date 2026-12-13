---
name: refresh-claude-token
description: Create or renew CLAUDE_CODE_OAUTH_TOKEN, the GitHub secret that lets the PR review and security scan workflows run Claude. Use when asked to refresh or renew the Claude token, or when the `review` or `security-scan` check fails with an authentication error (401, invalid or expired token, OAuth).
allowed-tools: Bash(gh secret list:*), Bash(gh run list:*), Bash(gh run view:*), Bash(gh run rerun:*), Bash(gh pr list:*)
---

# Renew the Claude token used by CI

`claude-review.yml` and `security-scan.yml` authenticate with the repo secret `CLAUDE_CODE_OAUTH_TOKEN`, generated
from a Claude Pro or Max subscription. The token is valid for one year. Human documentation: `docs/setup/claude-ci-token.md`.

Speak to the user in plain French. They may not be technical.

## The one rule

**The token must never pass through you.** Do not run `claude setup-token` or `gh secret set` yourself, not even with
the `!` prefix, and never ask the user to paste the token into the conversation. Both commands run in the user's own
terminal. If the user pastes a token anyway, tell them it is now exposed and must be regenerated, and start again.

## 1. Confirm it is an authentication problem

If the user came here because a check failed, read the latest failing run first:

```sh
gh run list -R MaCavePro/cavepro --workflow claude-review.yml --limit 5
gh run view <id> -R MaCavePro/cavepro --log-failed
```

- Authentication errors (401, `invalid`, `expired`, `OAuth`, `authentication`): renew, continue below.
- Usage limit errors (`rate limit`, `usage limit`, `quota`): the token is fine. Say so, suggest waiting or a bigger
  plan, and stop.
- Anything else: report what the log says and stop.

## 2. Guide the user

Check the prerequisites with them: a Claude Pro or Max subscription (its usage pays for every review) and admin
rights on `MaCavePro/cavepro`. Then give these steps, to run in **their own terminal**, outside Claude Code:

1. `claude setup-token`: sign in in the browser with the account that will pay; the terminal prints the token.
2. `gh secret set CLAUDE_CODE_OAUTH_TOKEN -R MaCavePro/cavepro`: paste the token at the prompt (it stays hidden),
   then Enter.

Wait until they say it is done.

## 3. Verify

1. `gh secret list -R MaCavePro/cavepro`: `CLAUDE_CODE_OAUTH_TOKEN` must show an update time of a few minutes ago.
   If not, the secret was not saved: go back to step 2.2.
2. Re-run the most recent `claude-review.yml` run on an open pull request (`gh pr list -R MaCavePro/cavepro`,
   `gh run list … --workflow claude-review.yml`, then `gh run rerun <id> -R MaCavePro/cavepro`). Wait for it to
   finish and read its result. If there is no open pull request, say that the token will be tested on the next one.
3. Tell the user in one or two sentences whether the review works again, remind them whose subscription now
   pays for the reviews, and give the expiry date: one year from today. Suggest a calendar reminder two weeks before.
