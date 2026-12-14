import { afterEach, describe, expect, it, vi } from "vitest";
import { assertServerEnv, authBaseURL } from "./env";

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

describe("assertServerEnv on a Vercel preview", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("does without BETTER_AUTH_URL: the preview knows its own address", () => {
    for (const [key, value] of Object.entries({
      ...valid,
      BETTER_AUTH_URL: "",
      VERCEL_ENV: "preview",
      VERCEL_URL: "cavepro-web-abc123-team.vercel.app",
    })) {
      vi.stubEnv(key, value);
    }
    expect(() => assertServerEnv()).not.toThrow();
  });

  it("still requires BETTER_AUTH_URL elsewhere", () => {
    for (const [key, value] of Object.entries({ ...valid, BETTER_AUTH_URL: "", VERCEL_ENV: "" })) {
      vi.stubEnv(key, value);
    }
    expect(() => assertServerEnv()).toThrow(/BETTER_AUTH_URL/);
  });

  it("still requires BETTER_AUTH_URL in production", () => {
    for (const [key, value] of Object.entries({
      ...valid,
      BETTER_AUTH_URL: "",
      VERCEL_ENV: "production",
      VERCEL_URL: "cavepro-web-abc123-team.vercel.app",
      FLAGS: "x",
      FLAGS_SECRET: "x",
    })) {
      vi.stubEnv(key, value);
    }
    expect(() => assertServerEnv()).toThrow(/BETTER_AUTH_URL/);
  });
});

describe("authBaseURL", () => {
  it("uses BETTER_AUTH_URL when set, even on a preview", () => {
    expect(
      authBaseURL({ BETTER_AUTH_URL: "https://cavepro.fr", VERCEL_ENV: "preview", VERCEL_URL: "x.vercel.app" }),
    ).toBe("https://cavepro.fr");
  });

  it("trusts only the preview's own deployment and branch addresses", () => {
    expect(
      authBaseURL({
        VERCEL_ENV: "preview",
        VERCEL_URL: "cavepro-web-abc123-team.vercel.app",
        VERCEL_BRANCH_URL: "cavepro-web-git-fix-x-team.vercel.app",
      }),
    ).toEqual({
      allowedHosts: ["cavepro-web-abc123-team.vercel.app", "cavepro-web-git-fix-x-team.vercel.app"],
      protocol: "https",
    });
  });

  it("gives nothing outside a preview, where BETTER_AUTH_URL is required", () => {
    expect(authBaseURL({ VERCEL_ENV: "production", VERCEL_URL: "x.vercel.app" })).toBeUndefined();
    expect(authBaseURL({})).toBeUndefined();
  });
});
