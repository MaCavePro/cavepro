import { z } from "zod";

/** Empty values (`SENTRY_DSN=` copied from .env.example) mean "not set". */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === "" ? undefined : value), schema.optional());

const serverEnv = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url(),
  SENTRY_DSN: optional(z.url()),
  FLAGS: optional(z.string()),
  FLAGS_SECRET: optional(z.string()),
});

/** Production must read real flag values; elsewhere flags fall back to their defaults. */
const productionEnv = serverEnv.extend({ FLAGS: z.string().min(1), FLAGS_SECRET: z.string().min(1) });

/** Called once at server start (instrumentation.ts). Lists every missing or invalid variable. */
export function assertServerEnv() {
  const schema = process.env.VERCEL_ENV === "production" ? productionEnv : serverEnv;
  const result = schema.safeParse(process.env);
  if (!result.success) {
    throw new Error(`Invalid server environment:\n${z.prettifyError(result.error)}`);
  }
}
