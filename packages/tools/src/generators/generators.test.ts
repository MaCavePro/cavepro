import { createTreeWithEmptyWorkspace } from "@nx/devkit/testing";
import { describe, expect, it } from "vitest";
import commandGenerator from "./command/generator.ts";
import moduleGenerator from "./module/generator.ts";
import tableGenerator from "./table/generator.ts";

describe("generators", () => {
  it("table: adds a tenant-scoped table to a new schema file and exports it", async () => {
    const tree = createTreeWithEmptyWorkspace();
    tree.write("packages/db/src/schema/index.ts", 'export * from "./auth";\n');
    await tableGenerator(tree, { name: "stock_lines", context: "stock" });
    const schema = tree.read("packages/db/src/schema/stock.ts", "utf-8")!;
    expect(schema).toContain('pgTable(\n  "stock_lines"');
    expect(schema).toContain("tenantId: text()");
    expect(tree.read("packages/db/src/schema/index.ts", "utf-8")).toContain('export * from "./stock";');
  });

  it("command: writes the command, its test and the export", async () => {
    const tree = createTreeWithEmptyWorkspace();
    tree.write("packages/domain-cellar/package.json", "{}");
    tree.write("packages/domain-cellar/src/index.ts", "");
    await commandGenerator(tree, { name: "record-delivery", project: "domain-cellar", resource: "stock", action: "adjust" });
    expect(tree.read("packages/domain-cellar/src/commands/record-delivery.ts", "utf-8")).toContain('name: "record.delivery"');
    expect(tree.exists("packages/domain-cellar/src/commands/record-delivery.test.ts")).toBe(true);
    expect(tree.read("packages/domain-cellar/src/index.ts", "utf-8")).toContain("recordDelivery, RecordDeliveryInput");
  });

  it("module: creates a domain package with the right tags", async () => {
    const tree = createTreeWithEmptyWorkspace();
    await moduleGenerator(tree, { name: "procurement" });
    const pkg = JSON.parse(tree.read("packages/domain-procurement/package.json", "utf-8")!);
    expect(pkg.nx.tags).toEqual(["type:domain", "scope:procurement"]);
  });
});
