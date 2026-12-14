import { z } from "zod";

/** Empty values (`SENTRY_DSN=` copied from .env.example) mean "not set". */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

type Env = Record<string, string | undefined>;

/** A Vercel preview knows its own address: BETTER_AUTH_URL may then be left unset (see authBaseURL). */
const isVercelPreview = (env: Env) => env.VERCEL_ENV === "preview" && !!env.VERCEL_URL;

const serverEnv = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: optional(z.url()),
  SENTRY_DSN: optional(z.url()),
  FLAGS: optional(z.string()),
  FLAGS_SECRET: optional(z.string()),
});

/** Production must read real flag values; elsewhere flags fall back to their defaults. */
const productionEnv = serverEnv.extend({ FLAGS: z.string().min(1), FLAGS_SECRET: z.string().min(1) });

/** Called once at server start (instrumentation.ts). Lists every missing or invalid variable. */
export function assertServerEnv() {
  const schema = (process.env.VERCEL_ENV === "production" ? productionEnv : serverEnv).superRefine((env, ctx) => {
    if (!env.BETTER_AUTH_URL && !isVercelPreview(process.env)) {
      ctx.addIssue({ code: "custom", path: ["BETTER_AUTH_URL"], message: "Required outside Vercel previews" });
    }
  });
  const result = schema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Invalid server environment:\n${z.prettifyError(result.error)}`);
  }
}

/** Better Auth's `baseURL` option: one fixed address, or the hosts a request may come from. */
export type AuthBaseURL = string | { allowedHosts: string[]; protocol: "https" };

/**
 * BETTER_AUTH_URL when set (local, production). On a Vercel preview without it, the preview's own addresses:
 * the deployment URL (`<project>-<hash>-<team>.vercel.app`, what CI's end-to-end tests open) and the branch URL
 * (`<project>-git-<branch>-<team>.vercel.app`, the one shared in pull requests). Only these exact hosts are
 * trusted, never `*.vercel.app`, which anyone can deploy to.
 */
export function authBaseURL(env: Env = process.env): AuthBaseURL | undefined {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL;
  if (!isVercelPreview(env)) return undefined;
  const allowedHosts = [env.VERCEL_URL, env.VERCEL_BRANCH_URL].filter((host): host is string => !!host);
  return { allowedHosts, protocol: "https" };
}
