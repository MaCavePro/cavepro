import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, ownerAc } from "better-auth/plugins/organization/access";

/**
 * Every action a member can take, by resource.
 * Add a resource here first, grant it to roles below, then declare it on the command().
 */
export const statement = {
  ...defaultStatements,
  wine: ["read", "create", "update", "delete"],
  stock: ["read", "adjust"],
  sale: ["read", "create"],
  recipe: ["read", "manage"],
} as const;

export const ac = createAccessControl(statement);

export const roles = {
  owner: ac.newRole({
    ...ownerAc.statements,
    wine: ["read", "create", "update", "delete"],
    stock: ["read", "adjust"],
    sale: ["read", "create"],
    recipe: ["read", "manage"],
  }),
  sommelier: ac.newRole({
    ...adminAc.statements,
    wine: ["read", "create", "update"],
    stock: ["read", "adjust"],
    sale: ["read", "create"],
    recipe: ["read", "manage"],
  }),
  server: ac.newRole({
    wine: ["read"],
    stock: ["read"],
    sale: ["read", "create"],
    recipe: ["read"],
  }),
};

export type Role = keyof typeof roles;
export type Resource = Exclude<keyof typeof statement, keyof typeof defaultStatements>;
export type Action<R extends Resource> = (typeof statement)[R][number];
