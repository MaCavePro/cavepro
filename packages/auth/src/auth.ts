import { db, member } from "@cavepro/db";
import * as schema from "@cavepro/db/schema";
import { authBaseURL } from "@cavepro/platform/env";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { authOptions } from "./auth-options";

/**
 * Self-hosted Better Auth. Each app (web, backoffice) runs it on its own domain via BETTER_AUTH_URL,
 * so sessions never cross from the tenant app to the backoffice. Vercel previews may leave it unset: they then
 * accept their own deployment and branch addresses only (authBaseURL).
 * Environment is validated at server start (platform/env, called from instrumentation.ts).
 */
export const auth = betterAuth({
  ...authOptions,
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: authBaseURL(),
  database: drizzleAdapter(db, { provider: "pg", schema }),
  databaseHooks: {
    session: {
      create: {
        // Open every new session on the user's restaurant, so the tenant is known from the first request.
        before: async (session) => {
          const [membership] = await db
            .select({ organizationId: member.organizationId })
            .from(member)
            .where(eq(member.userId, session.userId))
            .orderBy(member.createdAt)
            .limit(1);
          return { data: { ...session, activeOrganizationId: membership?.organizationId ?? null } };
        },
      },
    },
  },
  // nextCookies must stay last: it lets server actions set auth cookies.
  plugins: [...authOptions.plugins, nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
