#!/usr/bin/env node
/**
 * `pnpm db:branch [--reset] [--name <branch>]`
 *
 * Gives each developer a personal Neon branch, `dev-<user>`, and points .env.local at it.
 * - Created from main, then anonymised with scripts/anonymise.sql (same as the nightly agent branch),
 *   so no real names, emails or credentials reach a laptop.
 * - Not a child of agent-nightly: the nightly job deletes that branch, which Neon refuses while it has children.
 * - Re-running reuses the branch; `--reset` recreates it from main's current state.
 * - Fills BETTER_AUTH_SECRET in .env.local when it is empty.
 *
 * Needs `neonctl auth` once, and NEON_PROJECT_ID in .env.local (or the environment).
 */
import { neonConfig, Pool } from "@neondatabase/serverless";
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { userInfo } from "node:os";
import { parseArgs } from "node:util";
import { getEnvValue, setEnvValues } from "./env-file.mjs";

const root = new URL("../../../", import.meta.url);
const envPath = new URL(".env.local", root);
const examplePath = new URL(".env.example", root);
const anonymiseSql = readFileSync(new URL("./anonymise.sql", import.meta.url), "utf8");

const { values: args } = parseArgs({
  options: {
    reset: { type: "boolean", default: false },
    name: { type: "string" },
  },
});

let envText = existsSync(envPath) ? readFileSync(envPath, "utf8") : readFileSync(examplePath, "utf8");
const projectId = process.env.NEON_PROJECT_ID || getEnvValue(envText, "NEON_PROJECT_ID");
if (!projectId) fail("Set NEON_PROJECT_ID in .env.local (Neon console → project settings).");
if (!/^[a-z0-9-]+$/.test(projectId)) fail(`NEON_PROJECT_ID "${projectId}" is not a Neon project id.`);

const user = userInfo().username.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
const branch = args.name ?? `dev-${user}`;
if (!/^[a-z0-9-]+$/.test(branch)) fail(`Branch names use a-z, 0-9 and "-" only, not "${branch}".`);
if (["main", "agent-nightly", "preview"].includes(branch) || branch.startsWith("pr-")) {
  fail(`Refusing to use "${branch}": it belongs to production or CI.`);
}

function neonctl(...cmd) {
  try {
    return execFileSync("neonctl", [...cmd, "--project-id", projectId], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      // On Windows neonctl is a .cmd file, which Node only runs through a shell.
      // Safe: every argument is a fixed word or checked against [a-z0-9-] above.
      shell: process.platform === "win32",
    }).trim();
  } catch (error) {
    const stderr = error.stderr?.toString().trim();
    throw new Error(stderr || error.message);
  }
}

function branchExists(name) {
  try {
    neonctl("branches", "get", name, "--output", "json");
    return true;
  } catch {
    return false;
  }
}

function fail(message) {
  console.error(`db:branch: ${message}`);
  process.exit(1);
}

try {
  neonctl("branches", "list", "--output", "json");
} catch (error) {
  fail(`cannot reach Neon project ${projectId}. Run \`neonctl auth\` first.\n${error.message}`);
}

let created = false;
if (args.reset && branchExists(branch)) {
  console.log(`Deleting ${branch}…`);
  neonctl("branches", "delete", branch);
}
if (!branchExists(branch)) {
  console.log(`Creating ${branch} from main…`);
  neonctl("branches", "create", "--name", branch, "--parent", "main", "--output", "json");
  created = true;
}

const url = neonctl("connection-string", branch, "--pooled");
if (!url.startsWith("postgres")) fail(`unexpected connection string from neonctl: ${url.slice(0, 20)}…`);

if (created) {
  console.log("Anonymising…");
  neonConfig.webSocketConstructor ??= globalThis.WebSocket;
  const pool = new Pool({ connectionString: url });
  try {
    // A main that has never been migrated holds no data: nothing to anonymise.
    const { rows } = await pool.query(`select to_regclass('public."user"') is not null as migrated`);
    if (rows[0]?.migrated) await pool.query(anonymiseSql);
    else console.log("main has no schema yet: nothing to anonymise.");
  } catch (error) {
    // Never leave a copy of production data behind on a branch that is not anonymised.
    neonctl("branches", "delete", branch);
    fail(`anonymisation failed, branch ${branch} deleted: ${error.message}`);
  } finally {
    await pool.end().catch(() => {});
  }
}

const updates = { DATABASE_URL: url, NEON_PROJECT_ID: projectId };
if (!getEnvValue(envText, "BETTER_AUTH_SECRET")) updates.BETTER_AUTH_SECRET = randomBytes(32).toString("base64");
envText = setEnvValues(envText, updates);
writeFileSync(envPath, envText, { mode: 0o600 });

console.log(`.env.local now points at Neon branch ${branch}${created ? " (new, anonymised)" : ""}.`);
console.log("Next: pnpm db:migrate && pnpm db:seed && pnpm dev");
