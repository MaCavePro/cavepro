import { describe, expect, it } from "vitest";
import { getEnvValue, setEnvValues } from "./env-file.mjs";

describe("setEnvValues", () => {
  it("replaces existing keys in place and keeps comments and other lines", () => {
    const before = "# Neon\nDATABASE_URL=old\n\nBETTER_AUTH_SECRET=\nSENTRY_DSN=x\n";
    const after = setEnvValues(before, { DATABASE_URL: "postgres://new", BETTER_AUTH_SECRET: "s" });
    expect(after).toBe("# Neon\nDATABASE_URL=postgres://new\n\nBETTER_AUTH_SECRET=s\nSENTRY_DSN=x\n");
  });

  it("appends keys that are missing", () => {
    expect(setEnvValues("A=1\n", { NEON_PROJECT_ID: "p" })).toBe("A=1\nNEON_PROJECT_ID=p\n");
    expect(setEnvValues("", { A: "1" })).toBe("A=1\n");
  });
});

describe("getEnvValue", () => {
  it("treats empty values as missing", () => {
    expect(getEnvValue("BETTER_AUTH_SECRET=\n", "BETTER_AUTH_SECRET")).toBeUndefined();
    expect(getEnvValue("NEON_PROJECT_ID= abc \n", "NEON_PROJECT_ID")).toBe("abc");
  });
});
