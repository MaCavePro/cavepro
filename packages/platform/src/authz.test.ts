import { describe, expect, it } from "vitest";
import { can, parseRoles } from "./authz";

describe("can()", () => {
  it("lets an owner delete a wine", () => {
    expect(can({ roles: ["owner"] }, "delete", "wine")).toBe(true);
  });

  it("lets a sommelier adjust stock but not delete a wine", () => {
    expect(can({ roles: ["sommelier"] }, "adjust", "stock")).toBe(true);
    expect(can({ roles: ["sommelier"] }, "delete", "wine")).toBe(false);
  });

  it("lets a server record a sale but not adjust stock", () => {
    expect(can({ roles: ["server"] }, "create", "sale")).toBe(true);
    expect(can({ roles: ["server"] }, "adjust", "stock")).toBe(false);
  });

  it("denies an actor with no known role", () => {
    expect(can({ roles: [] }, "read", "wine")).toBe(false);
  });
});

describe("parseRoles()", () => {
  it("keeps known roles and drops unknown ones", () => {
    expect(parseRoles("server, sommelier,admin")).toEqual(["server", "sommelier"]);
  });
});
