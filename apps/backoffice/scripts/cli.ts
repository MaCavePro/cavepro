/** Shared by the admin:* scripts: they write to the database in DATABASE_URL, production included. */
import { closeDb } from "@cavepro/db";
import { z } from "zod";

/** A restaurant's slug, also its id (tenant id). */
export const Slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "lowercase letters, digits and dashes");

/** Says which database is about to be written to, before anything is. */
export function announceDatabase() {
  console.log(`Database: ${new URL(process.env.DATABASE_URL ?? "postgres://unset").host}`);
}

/** Runs the script, prints a readable error (Zod issues included) with exit code 1, and always closes the pool. */
export function run(main: () => Promise<void>) {
  main()
    .catch((error: unknown) => {
      console.error(error instanceof z.ZodError ? z.prettifyError(error) : error instanceof Error ? error.message : error);
      process.exitCode = 1;
    })
    .finally(() => closeDb());
}
