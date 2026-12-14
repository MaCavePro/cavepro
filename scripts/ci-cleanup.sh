#!/usr/bin/env bash
# Removes what CI created for a pull request: its Neon branch (pr-<number>) and the DATABASE_URL that points the
# Vercel previews of its Git branch (web and backoffice projects) at it. Used by .github/workflows/pr-closed.yml and cleanup-sweep.yml.
#
#   scripts/ci-cleanup.sh neon pr-<number>     delete that Neon branch if it exists
#   scripts/ci-cleanup.sh vercel <git-branch>  remove the preview DATABASE_URL set for that Git branch, in both projects
#   scripts/ci-cleanup.sh sweep                both, for every pull request that is no longer open
#
# Env: NEON_API_KEY, NEON_PROJECT_ID; VERCEL_ORG_ID (team_…), and per app VERCEL_WEB_PROJECT_ID (prj_…) with
# VERCEL_WEB_TOKEN, VERCEL_BACKOFFICE_PROJECT_ID with VERCEL_BACKOFFICE_TOKEN;
# GH_TOKEN and GITHUB_REPOSITORY for sweep. "Nothing to delete" is fine; any other error fails the job.
set -euo pipefail

neon_branches() {
  # Captured by the caller in a variable, so a Neon error stops the script instead of reading as "no branch".
  neonctl branches list --project-id "$NEON_PROJECT_ID" -o json |
    jq -r '(if type == "array" then . else .branches end)[].name'
}

neon_delete() { # <name> <current branch list>
  [[ "$1" =~ ^pr-[0-9]+$ ]] || { echo "::error::Refusing to delete the Neon branch '$1': only pr-<number>."; exit 1; }
  if grep -qxF "$1" <<<"$2"; then
    neonctl branches delete "$1" --project-id "$NEON_PROJECT_ID" >/dev/null
    echo "Deleted the Neon branch $1."
  else
    echo "No Neon branch $1: nothing to delete."
  fi
}

vercel_use() { # <WEB|BACKOFFICE>: selects that app's project and token for the calls below
  local project_var="VERCEL_$1_PROJECT_ID" token_var="VERCEL_$1_TOKEN"
  VERCEL_PROJECT_ID=${!project_var:-} VERCEL_TOKEN=${!token_var:-}
  if [[ -z "$VERCEL_TOKEN" || "${VERCEL_ORG_ID:-}" != team_* || "$VERCEL_PROJECT_ID" != prj_* ]]; then
    echo "::warning::Vercel is not set up for $1 (VERCEL_ORG_ID, $project_var, $token_var): its preview variables were not checked. See docs/setup/vercel-ci-token.md"
    return 1
  fi
}

APPS=(WEB BACKOFFICE)

vercel_api() { # <method> <path>; responses may hold variable values: callers never print them
  curl -sS --fail -X "$1" -H "Authorization: Bearer $VERCEL_TOKEN" \
    "https://api.vercel.com$2$([[ $2 == *\?* ]] && echo '&' || echo '?')teamId=$VERCEL_ORG_ID"
}

vercel_envs() { vercel_api GET "/v10/projects/$VERCEL_PROJECT_ID/env"; }

vercel_delete() { # <git branch> <env list JSON>
  [[ -n "$1" ]] || { echo "::error::No Git branch given: refusing to touch preview variables."; exit 1; }
  # Only variables tied to that Git branch: the shared preview DATABASE_URL has no gitBranch and is never selected.
  local ids
  ids=$(jq -r --arg b "$1" '.envs[] | select(.key == "DATABASE_URL" and .gitBranch == $b) | .id' <<<"$2")
  if [[ -z "$ids" ]]; then
    echo "No preview DATABASE_URL for the Git branch $1 in $VERCEL_PROJECT_ID: nothing to remove."
    return
  fi
  for id in $ids; do vercel_api DELETE "/v9/projects/$VERCEL_PROJECT_ID/env/$id" >/dev/null; done
  echo "Removed the preview DATABASE_URL for the Git branch $1 in $VERCEL_PROJECT_ID."
}

case "${1:-}" in
  neon)
    branches=$(neon_branches)
    neon_delete "${2:?pr-<number>}" "$branches"
    ;;
  vercel)
    for app in "${APPS[@]}"; do
      vercel_use "$app" || continue
      envs=$(vercel_envs)
      vercel_delete "${2:?git branch}" "$envs"
    done
    ;;
  sweep)
    open=$(gh pr list -R "$GITHUB_REPOSITORY" --state open --limit 1000 --json number,headRefName)
    open_numbers=$(jq -r '.[].number' <<<"$open")
    open_refs=$(jq -r '.[].headRefName' <<<"$open")

    # Each part says what it checked, also when there is nothing to remove.
    branches=$(neon_branches)
    copies=$(grep -E '^pr-[0-9]+$' <<<"$branches" || true)
    kept=0 removed=0
    for name in $copies; do
      if grep -qxF "${name#pr-}" <<<"$open_numbers"; then kept=$((kept + 1)); else neon_delete "$name" "$branches"; removed=$((removed + 1)); fi
    done
    echo "Neon: $((kept + removed)) pr-* copies, $kept of open pull requests kept, $removed removed."

    for app in "${APPS[@]}"; do
      vercel_use "$app" || continue
      envs=$(vercel_envs)
      kept=0 removed=0
      while IFS= read -r ref; do
        [[ -n "$ref" ]] || continue
        if grep -qxF "$ref" <<<"$open_refs"; then kept=$((kept + 1)); else vercel_delete "$ref" "$envs"; removed=$((removed + 1)); fi
      done < <(jq -r '[.envs[] | select(.key == "DATABASE_URL" and (.gitBranch // "") != "") | .gitBranch] | unique[]' <<<"$envs")
      echo "Vercel $app ($VERCEL_PROJECT_ID): $((kept + removed)) Git branches with their own DATABASE_URL, $kept of open pull requests kept, $removed removed."
    done
    echo "Sweep done."
    ;;
  *)
    echo "Usage: $0 neon pr-<number> | vercel <git-branch> | sweep" >&2
    exit 2
    ;;
esac
