# ADR-012 — Lightweight domain-driven design
Decision. Adopt DDD's strategic parts (bounded contexts, a shared vocabulary, aggregates where there are real invariants, domain events between contexts) and skip its heavy tactical machinery. Jonathan is the domain expert; the vocabulary is written with him and is the reference agents code against.
Bounded contexts. Each is an Nx scope (ADR-001); contexts talk only through public commands and outbox events.
Context
 | Owns
 | Talks to others via
 |
Inventory (cellar)
 | Stock ledger, levels, counts, transfers between sites
 | Commands; stock.* events
 |
Service (bar)
 | Pours, glass and bottle sales, by-the-glass pricing
 | Records movements through Inventory's commands
 |
Recipes (cocktails)
 | Recipes, ingredient costs, cocktail ROI
 | Reads costs from Procurement and levels from Inventory
 |
Procurement (documents)
 | Suppliers, invoices, deliveries, ingestion
 | delivery.confirmed → Inventory
 |
Control (rules)
 | Rules, detectors, discrepancies, alerts
 | Consumes stock.* events
 |
Tenancy and identity
 | Tenants, sites, memberships, plans, quotas
 | Context passed into every command
 |
Aggregates. Only where an invariant must hold inside one transaction: the stock ledger per stock line (append-only, balance derived), the document lifecycle (status transitions, quota reservation), the discrepancy (open → resolved with exactly one corrective movement), and the recipe (ingredient quantities make one serving). Each is changed by one command() in one transaction.
Kept out. A repository layer over Drizzle (already a typed data mapper), value-object classes (Zod-branded types such as Ml, Cents, SkuId instead), full event sourcing or CQRS (the stock ledger is already event-sourced; everything else is CRUD plus the audit log), and anti-corruption layers between our own modules. Anti-corruption layers are kept for external systems only: the DocumentExtractor and extraction schema around Mistral, and the e-invoice parsers.
Model correction. A single wine_id was standing for four different things. Stock is counted and priced per SKU, so movements, levels, discrepancies and aliases now reference sku_id:

```
create table wines (            -- the wine itself
  id uuid primary key, tenant_id uuid not null,
  producer text not null, appellation text, cuvee text, colour text not null
);
create table vintages (         -- a wine in a given year (null year = non-vintage)
  id uuid primary key, tenant_id uuid not null,
  wine_id uuid not null references wines(id), year smallint
);
create table skus (             -- vintage + format: what is counted and priced
  id uuid primary key, tenant_id uuid not null,
  vintage_id uuid not null references vintages(id),
  format_ml integer not null,   -- 375, 750, 1500, BIB 3000
  label text not null,          -- display name
  search_label text not null,   -- normalised text for matching (ADR-007)
  price_cents integer
);
-- a stock line is (site_id, sku_id) in stock_levels
```
Reference data. Every wine belongs to its tenant; LWIN and INAO only help create and check it. See ADR-013.
