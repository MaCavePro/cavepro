import { afterEach, describe, expect, it, vi } from "vitest";
import { assertServerEnv } from "./env";

const valid = {
  DATABASE_URL: "postgresql://u:p@ep-x.eu-central-1.aws.neon.tech/db",
  BETTER_AUTH_SECRET: "x".repeat(32),
  BETTER_AUTH_URL: "http://localhost:3000",
};

describe("assertServerEnv", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("accepts empty optional values copied from .env.example", () => {
    for (const [key, value] of Object.entries({ ...valid, SENTRY_DSN: "", FLAGS: "", FLAGS_SECRET: "" })) {
      vi.stubEnv(key, value);
    }
    expect(() => assertServerEnv()).not.toThrow();
  });

  it("names every missing or invalid variable", () => {
    vi.stubEnv("DATABASE_URL", "");
    vi.stubEnv("BETTER_AUTH_SECRET", "short");
    vi.stubEnv("BETTER_AUTH_URL", valid.BETTER_AUTH_URL);
    vi.stubEnv("SENTRY_DSN", "not a url");
    expect(() => assertServerEnv()).toThrow(/DATABASE_URL[\s\S]*BETTER_AUTH_SECRET[\s\S]*SENTRY_DSN/);
  });
});

describe("assertServerEnv in production", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("requires Vercel Flags so entitlements are never silently defaulted", () => {
    for (const [key, value] of Object.entries({ ...valid, VERCEL_ENV: "production", FLAGS: "", FLAGS_SECRET: "" })) {
      vi.stubEnv(key, value);
    }
    expect(() => assertServerEnv()).toThrow(/FLAGS/);
  });
});
