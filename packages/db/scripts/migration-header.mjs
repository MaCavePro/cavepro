// Prepends lock and statement timeouts to every new migration, so a migration waiting on a lock
// fails fast instead of queueing every query behind it (Squawk require-lock-timeout / require-statement-timeout).
// SET LOCAL: drizzle-kit runs each migration in a transaction, and session-level SET is banned (ADR-009).
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

const HEADER = "SET LOCAL lock_timeout = '5s';--> statement-breakpoint\nSET LOCAL statement_timeout = '60s';--> statement-breakpoint\n";
const dir = new URL("../migrations/", import.meta.url);

for (const name of readdirSync(dir).filter((f) => f.endsWith(".sql"))) {
  const path = new URL(name, dir);
  const sql = readFileSync(path, "utf8");
  if (!sql.startsWith("SET LOCAL lock_timeout")) writeFileSync(path, HEADER + sql);
}
