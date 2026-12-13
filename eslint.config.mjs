import nx from "@nx/eslint-plugin";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import { defineConfig, globalIgnores } from "eslint/config";

/**
 * One config for the whole monorepo. Each project runs `eslint .`, which finds this file.
 * The rules below are the mechanical half of ADR-001 and ADR-009: an agent that breaks a boundary
 * fails CI instead of relying on a reviewer to notice.
 */
export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    settings: { next: { rootDir: ["apps/*/"] } },
  },

  // ADR-001: module boundaries. Apps compose domains; the bar reads the cellar only through cellar-public.
  {
    files: ["**/*.{ts,tsx}"],
    plugins: { "@nx": nx },
    rules: {
      "@nx/enforce-module-boundaries": [
        "error",
        {
          enforceBuildableLibDependency: false,
          allow: [],
          depConstraints: [
            { sourceTag: "type:app", onlyDependOnLibsWithTags: ["type:domain", "type:ui", "type:shared"] },
            { sourceTag: "type:domain", onlyDependOnLibsWithTags: ["type:domain", "type:shared"] },
            { sourceTag: "type:ui", onlyDependOnLibsWithTags: ["type:ui", "type:shared"] },
            { sourceTag: "type:shared", onlyDependOnLibsWithTags: ["type:shared"] },
            { sourceTag: "scope:cellar", onlyDependOnLibsWithTags: ["scope:cellar", "scope:platform"] },
            { sourceTag: "scope:cellar-public", onlyDependOnLibsWithTags: ["scope:cellar", "scope:platform"] },
            { sourceTag: "scope:bar", onlyDependOnLibsWithTags: ["scope:bar", "scope:cellar-public", "scope:platform"] },
            {
              sourceTag: "scope:cocktails",
              onlyDependOnLibsWithTags: ["scope:cocktails", "scope:cellar-public", "scope:platform"],
            },
            { sourceTag: "scope:platform", onlyDependOnLibsWithTags: ["scope:platform"] },
            { sourceTag: "scope:backoffice", onlyDependOnLibsWithTags: ["scope:platform"] },
          ],
        },
      ],
    },
  },

  // ADR-009: database driver discipline and exact numbers everywhere.
  {
    files: ["**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "@neondatabase/serverless", message: "Only packages/db talks to the driver." }],
          patterns: [
            {
              group: ["drizzle-orm/neon-http"],
              message: "The HTTP driver has no interactive transactions; use the Pool in packages/db.",
            },
          ],
        },
      ],
      "no-restricted-globals": [
        "error",
        { name: "parseFloat", message: "Money and quantities are exact: parse with decimal.js (see platform/units)." },
      ],
      "no-restricted-properties": [
        "error",
        { object: "Number", property: "parseFloat", message: "Parse with decimal.js (see platform/units)." },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "TaggedTemplateExpression[tag.name='sql'] TemplateElement[value.raw=/^\\s*set\\s+(?!local\\b)/i]",
          message: "Session-level SET leaks across pooled connections; use SET LOCAL inside a transaction.",
        },
      ],
    },
  },
  {
    files: ["packages/db/**"],
    rules: { "no-restricted-imports": "off" },
  },

  // ADR-001 / ADR-009 command layer: writes happen only inside command() in packages/*/src/commands.
  {
    files: ["apps/**/*.{ts,tsx}", "packages/*/src/**/*.{ts,tsx}"],
    ignores: ["packages/*/src/commands/**", "packages/db/**", "packages/auth/**", "**/*.test.ts", "apps/*/scripts/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector:
            "CallExpression[callee.object.name=/^(db|tx)$/][callee.property.name=/^(insert|update|delete|execute)$/]",
          message: "State changes go through a command() in a domain package's src/commands (ADR-001).",
        },
        {
          selector: "TaggedTemplateExpression[tag.name='sql'] TemplateElement[value.raw=/^\\s*set\\s+(?!local\\b)/i]",
          message: "Session-level SET leaks across pooled connections; use SET LOCAL inside a transaction.",
        },
      ],
    },
  },

  // ADR-015: no hard-coded UI text in the apps; every string comes from packages/i18n/messages.
  {
    files: ["apps/**/*.tsx"],
    rules: { "react/jsx-no-literals": ["error", { noStrings: false, ignoreProps: true }] },
  },

  globalIgnores([
    "**/.next/**",
    "**/out/**",
    "**/build/**",
    "**/next-env.d.ts",
    "**/playwright-report/**",
    "**/test-results/**",
    "**/migrations/**",
    ".nx/**",
    "packages/tools/files/**",
  ]),
]);
