#!/usr/bin/env node
/**
 * `node scripts/vercel-ci-token.mjs --app <web|backoffice> --team <team_…> --project <prj_…> [--days 365]`
 *
 * Creates a Vercel token limited to one app's Vercel project, with an expiry date, and stores it straight in the
 * GitHub secret VERCEL_<APP>_TOKEN. Also sets the variables VERCEL_ORG_ID and VERCEL_<APP>_PROJECT_ID.
 * Run it once per app: each project has its own token, so a token can only change its own app.
 * The token is never printed or written to disk: it goes from Vercel's response to `gh secret set` in memory.
 * Needs `vercel login` and `gh auth login`, an account that can manage the team's project, and admin on the repo.
 * Docs: docs/setup/vercel-ci-token.md.
 */
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";

const { values: args } = parseArgs({
  options: {
    app: { type: "string" },
    team: { type: "string" },
    project: { type: "string" },
    days: { type: "string", default: "365" },
    repo: { type: "string", default: "MaCavePro/cavepro" },
    name: { type: "string" },
  },
});

function fail(message) {
  console.error(`vercel-ci-token: ${message}`);
  process.exit(1);
}

if (args.app !== "web" && args.app !== "backoffice") fail("--app web or --app backoffice is required.");
const APP = args.app.toUpperCase();
const secretName = `VERCEL_${APP}_TOKEN`;
const projectVariable = `VERCEL_${APP}_PROJECT_ID`;
args.name ??= `github-ci-${args.app}`;

// Every value ends up in a command line (through a shell on Windows): accept only plain identifiers.
const id = /^[A-Za-z0-9_-]+$/;
if (!args.team || !/^team_[A-Za-z0-9]+$/.test(args.team)) fail("--team <team_…> is required: Team Settings → General → Team ID.");
if (!args.project || !/^prj_[A-Za-z0-9]+$/.test(args.project)) fail("--project <prj_…> is required.");
if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(args.repo)) fail(`--repo "${args.repo}" is not owner/name.`);
if (!id.test(args.name)) fail(`--name "${args.name}" may use letters, digits, - and _ only.`);
const days = Number.parseInt(args.days, 10);
if (!(days >= 1 && days <= 365)) fail("--days must be between 1 and 365.");
const expiresAt = Date.now() + days * 24 * 60 * 60 * 1000;

function run(cmd, cmdArgs, input) {
  return spawnSync(cmd, cmdArgs, {
    input,
    encoding: "utf8",
    stdio: [input === undefined ? "ignore" : "pipe", "pipe", "pipe"],
    shell: process.platform === "win32", // vercel and gh may be .cmd shims on Windows
  });
}

// 1. Create the token: POST /v3/user/tokens. Its response carries the token once, in `bearerToken`.
const created = run("vercel", [
  "api", "/v3/user/tokens", "-X", "POST",
  "-f", `name=${args.name}`, "-f", `projectId=${args.project}`, "-F", `expiresAt=${expiresAt}`,
  "--scope", args.team, "--raw",
]);
if (created.status !== 0) fail(`Vercel refused to create the token:\n${created.stderr.trim()}`);
let response;
try {
  response = JSON.parse(created.stdout);
} catch {
  fail("Vercel's answer was not JSON (it is not shown, in case it contains the token).");
}
const token = response.bearerToken;
if (typeof token !== "string" || token.length < 20) {
  fail("Vercel's answer has no token (its content is not shown).");
}

// 2. Store it. gh reads the value from stdin when it is not a terminal.
const stored = run("gh", ["secret", "set", secretName, "-R", args.repo], token);
if (stored.status !== 0) {
  fail(
    `GitHub refused the secret:\n${stored.stderr.trim()}\n` +
      `The new Vercel token "${args.name}" is unused: revoke it with ` +
      `\`vercel tokens revoke ${response.token?.id ?? "<id from vercel tokens list>"}\`.`,
  );
}

// 3. Non-secret settings the workflows read next to the token.
for (const [name, value] of [["VERCEL_ORG_ID", args.team], [projectVariable, args.project]]) {
  const set = run("gh", ["variable", "set", name, "--body", value, "-R", args.repo]);
  if (set.status !== 0) fail(`Could not set the variable ${name}:\n${set.stderr.trim()}`);
}

const expiry = new Date(expiresAt).toISOString().slice(0, 10);
console.log(`${secretName} stored in ${args.repo} (token "${args.name}", id ${response.token?.id ?? "unknown"}).`);
console.log(`Limited to the ${args.app} project ${args.project}. Expires on ${expiry}: renew it before then.`);
