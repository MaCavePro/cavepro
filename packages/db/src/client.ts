import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { z } from "zod";
import * as schema from "./schema";

/**
 * The only database handle in the codebase.
 * WebSocket Pool driver, not HTTP: commands need interactive transactions.
 * Only packages/db and packages/platform (command()) may import it; lint enforces this.
 * Created on first use, so importing a package never needs DATABASE_URL.
 */
function connect() {
  const url = z.url().parse(process.env.DATABASE_URL, { error: () => "DATABASE_URL must be set" });
  const pool = new Pool({ connectionString: url });
  return { pool, db: drizzle(pool, { schema, casing: "snake_case" }) };
}

type Connection = ReturnType<typeof connect>;
let connection: Connection | undefined;
const current = () => (connection ??= connect());

export type Db = Connection["db"];
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
/** Anything that can run a query: the pool or an open transaction. */
export type Queryable = Db | Tx;

export const db: Db = new Proxy({} as Db, {
  get: (_, prop) => Reflect.get(current().db, prop),
});

export async function closeDb() {
  await connection?.pool.end();
  connection = undefined;
}
