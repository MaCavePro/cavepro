import { formatFiles, writeJson, type Tree } from "@nx/devkit";

type Schema = { name: string };

/**
 * Creates packages/domain-<name> tagged type:domain, scope:<name>.
 * Afterwards: add a depConstraint for scope:<name> in eslint.config.mjs, an entitlement flag in
 * packages/platform/src/flags.ts, and the bounded context to docs/adr/ADR-012.
 */
export default async function moduleGenerator(tree: Tree, options: Schema) {
  const name = options.name.toLowerCase();
  const root = `packages/domain-${name}`;
  if (tree.exists(root)) throw new Error(`${root} already exists`);

  writeJson(tree, `${root}/package.json`, {
    name: `@cavepro/domain-${name}`,
    private: true,
    type: "module",
    exports: { ".": "./src/index.ts" },
    nx: { tags: ["type:domain", `scope:${name}`] },
    scripts: { lint: "eslint .", typecheck: "tsc --noEmit", test: "vitest run --passWithNoTests" },
    dependencies: { "@cavepro/platform": "workspace:*", zod: "^4.6.7" },
  });
  writeJson(tree, `${root}/tsconfig.json`, { extends: "../../tsconfig.base.json", include: ["src"] });
  tree.write(
    `${root}/src/index.ts`,
    `/**\n * ${name} bounded context. Talks to other contexts only through their public entry points.\n */\nexport {};\n`,
  );

  await formatFiles(tree);
  return () => {
    console.log(
      `Next: pnpm install; add scope:${name} to eslint.config.mjs depConstraints; add moduleFlags.${name} in packages/platform/src/flags.ts.`,
    );
  };
}
