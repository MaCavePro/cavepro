import { sql } from "drizzle-orm";
import { check, index, integer, pgEnum, pgTable, smallint, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { organization } from "./auth";

/**
 * Inventory (cellar) bounded context, ADR-012.
 * wine → vintage → SKU. Stock is counted and priced per SKU (a vintage in one format).
 * Every table carries tenant_id (the restaurant's organization id) and leads its indexes with it.
 */

export const colour = pgEnum("colour", ["red", "white", "rose", "orange"]);

const tenantId = () =>
  text()
    .notNull()
    .references(() => organization.id, { onDelete: "cascade" });

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/** The wine itself: a producer's cuvée in an appellation. */
export const wines = pgTable(
  "wines",
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: tenantId(),
    producer: text().notNull(),
    cuvee: text(),
    appellation: text(),
    colour: colour().notNull(),
    ...timestamps,
  },
  (t) => [index("wines_tenant_idx").on(t.tenantId, t.id)],
);

/** A wine in a given year. A null year is a non-vintage wine. */
export const vintages = pgTable(
  "vintages",
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: tenantId(),
    wineId: uuid()
      .notNull()
      .references(() => wines.id, { onDelete: "cascade" }),
    year: smallint(),
    ...timestamps,
  },
  (t) => [
    index("vintages_tenant_idx").on(t.tenantId, t.wineId),
    unique("vintages_wine_year_uq").on(t.tenantId, t.wineId, t.year).nullsNotDistinct(),
    check("vintages_year_range", sql`${t.year} is null or ${t.year} between 1800 and 2200`),
  ],
);

/** A vintage in one format: the unit that is counted and priced. */
export const skus = pgTable(
  "skus",
  {
    id: uuid().primaryKey().defaultRandom(),
    tenantId: tenantId(),
    vintageId: uuid()
      .notNull()
      .references(() => vintages.id, { onDelete: "cascade" }),
    formatMl: integer().notNull(),
    label: text().notNull(),
    searchLabel: text().notNull(),
    priceCents: integer(),
    ...timestamps,
  },
  (t) => [
    index("skus_tenant_idx").on(t.tenantId, t.id),
    unique("skus_vintage_format_uq").on(t.tenantId, t.vintageId, t.formatMl),
    check("skus_format_positive", sql`${t.formatMl} > 0`),
    check("skus_price_nonnegative", sql`${t.priceCents} is null or ${t.priceCents} >= 0`),
  ],
);
