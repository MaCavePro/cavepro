// Runs on `pnpm install` (the `prepare` script): installs the git hooks defined in hk.pkl.
// Skipped in CI and on Vercel, which run the same checks themselves and have no hk.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

if (process.env.CI || process.env.VERCEL || !existsSync(".git")) process.exit(0);

// --mise: hooks start hk through `mise x`, so they work from editors and Claude Code without PATH setup.
const result = spawnSync("hk", ["install", "--mise"], { stdio: "inherit", shell: process.platform === "win32" });
if (result.status !== 0) {
  console.warn(
    "\n⚠ Git hooks NOT installed: hk is missing. Run `mise install`, then `pnpm install` again.\n" +
      "  Without hooks, commits skip lint and message checks (CI still runs them).\n",
  );
}
