import { db, type Tx } from "@cavepro/db";
import type { z } from "zod";
import { assertCan } from "./authz";
import type { TenantCtx } from "./context";
import type { Action, Resource } from "./permissions";

/**
 * Every state change in a domain package is declared once with command() (ADR-001, ADR-009):
 * Zod in, permission check, one transaction, Drizzle out.
 * Writes (tx.insert / tx.update / tx.delete) are only allowed inside `run`; lint enforces it.
 *
 * Audit log (ADR-008) and outbox (ADR-003) will hook in here when those ADRs are applied.
 */
export function command<S extends z.ZodType, O, R extends Resource>(def: {
  /** Dotted event-style name, e.g. "sku.price.updated". */
  name: string;
  input: S;
  permission: { resource: R; action: Action<R> };
  run: (tx: Tx, ctx: TenantCtx, input: z.output<S>) => Promise<O>;
}) {
  const handler = async (ctx: TenantCtx, raw: z.input<S>): Promise<O> => {
    assertCan(ctx, def.permission.action, def.permission.resource);
    const input = def.input.parse(raw);
    return db.transaction((tx) => def.run(tx, ctx, input));
  };
  return Object.assign(handler, { commandName: def.name, input: def.input, permission: def.permission });
}

export type Command = ReturnType<typeof command>;
