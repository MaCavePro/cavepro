import { formatFiles, type Tree } from "@nx/devkit";
import { camel } from "../names.ts";

type Schema = { name: string; context: string };

/**
 * Adds a tenant-scoped table to packages/db/src/schema/<context>.ts and a tenant-isolation test stub.
 * Then run `pnpm db:generate` to write the migration and `pnpm db:lint` to check it with Squawk.
 */
export default async function tableGenerator(tree: Tree, options: Schema) {
  const table = options.name;
  const symbol = camel(table);
  const schemaFile = `packages/db/src/schema/${options.context}.ts`;

  const definition = `
export const ${symbol} = pgTable(
  "${table}",
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: text()
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    // TODO: columns. Money in integer cents, volumes in integer millilitres.
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("${table}_tenant_idx").on(t.tenantId, t.id)],
);
`;

  if (tree.exists(schemaFile)) {
    tree.write(schemaFile, tree.read(schemaFile, "utf-8") + definition);
  } else {
    tree.write(
      schemaFile,
      `import { index, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";\nimport { organization } from "./auth";\n${definition}`,
    );
    const index = "packages/db/src/schema/index.ts";
    tree.write(index, `${tree.read(index, "utf-8")}export * from "./${options.context}";\n`);
  }

  const testFile = `packages/db/tests/${table}.isolation.todo.md`;
  tree.write(
    testFile,
    `# ${table}: tenant isolation\n\nAdd a block to the owning domain package's tests/isolation.test.ts covering every query and command that touches \`${table}\`, then delete this file.\n`,
  );

  await formatFiles(tree);
  return () => {
    console.log(`Next: pnpm db:generate && pnpm db:lint, then write the isolation test (${testFile}).`);
  };
}
