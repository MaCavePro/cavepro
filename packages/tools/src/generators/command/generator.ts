import { formatFiles, type Tree } from "@nx/devkit";
import { camel, eventName, pascal } from "../names.ts";

type Schema = { name: string; project: string; resource: string; action: string };

/** Scaffolds a command(), its export and a permission test in a domain package. */
export default async function commandGenerator(tree: Tree, options: Schema) {
  const root = `packages/${options.project}`;
  if (!tree.exists(`${root}/package.json`)) throw new Error(`No package at ${root}`);

  const fn = camel(options.name);
  const Input = `${pascal(options.name)}Input`;

  tree.write(
    `${root}/src/commands/${options.name}.ts`,
    `import { command } from "@cavepro/platform";
import { z } from "zod";

export const ${Input} = z.object({
  // TODO: input fields. Use branded types (Ml, Cents, SkuId) for quantities, money and ids.
});

export const ${fn} = command({
  name: "${eventName(options.name)}",
  input: ${Input},
  permission: { resource: "${options.resource}", action: "${options.action}" },
  run: async (tx, ctx, input) => {
    // Every query filters on ctx.tenantId.
    void tx;
    void ctx;
    void input;
    throw new Error("Not implemented");
  },
});
`,
  );

  tree.write(
    `${root}/src/commands/${options.name}.test.ts`,
    `import { can, ForbiddenError, roles, type Role, type TenantCtx } from "@cavepro/platform";
import { describe, expect, it } from "vitest";
import { ${fn} } from "./${options.name}";

const ctx = (role: Role): TenantCtx => ({
  userId: "u1",
  tenantId: "t1",
  roles: [role],
  locale: "fr",
  timeZone: "Europe/Paris",
  requestId: "test",
});

describe("${fn}", () => {
  it("is refused to every role without ${options.action} on ${options.resource}", async () => {
    for (const role of Object.keys(roles) as Role[]) {
      if (can({ roles: [role] }, "${options.action}", "${options.resource}")) continue;
      await expect(${fn}(ctx(role), {} as never)).rejects.toBeInstanceOf(ForbiddenError);
    }
  });

  it.todo("does what it says, for the acting tenant only (add to tests/isolation.test.ts)");
});
`,
  );

  const index = `${root}/src/index.ts`;
  tree.write(index, `${tree.read(index, "utf-8")}export { ${fn}, ${Input} } from "./commands/${options.name}";\n`);

  await formatFiles(tree);
}
