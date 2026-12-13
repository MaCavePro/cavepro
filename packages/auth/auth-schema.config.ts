/**
 * Config used only by `pnpm auth:generate` to write packages/db/src/schema/auth.ts.
 * The Better Auth CLI cannot load src/auth.ts (server-only imports, live database),
 * so this mirrors its schema-affecting options with a placeholder database.
 */
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { authOptions } from "./src/auth-options";

export const auth = betterAuth({
  ...authOptions,
  database: drizzleAdapter({} as never, { provider: "pg" }),
});
