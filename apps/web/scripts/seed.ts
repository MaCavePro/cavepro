/**
 * Seeds a demo restaurant with anonymised data, for previews and local development (ADR-009).
 * Idempotent and resumable: re-running completes a partial seed and never duplicates. Never run against production.
 *
 *   pnpm db:seed            (DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL; SEED_PASSWORD optional)
 */
import { auth } from "@cavepro/auth";
import { closeDb, db, member, organization, user } from "@cavepro/db";
import { addSku, createWine, listSkus, type WineId } from "@cavepro/domain-cellar";
import type { TenantCtx } from "@cavepro/platform";
import { and, eq } from "drizzle-orm";

if (process.env.VERCEL_ENV === "production") throw new Error("Refusing to seed production");

const TENANT_ID = "demo-restaurant";
const PASSWORD = process.env.SEED_PASSWORD || "cavepro-demo-password";
const PEOPLE = [
  { email: "proprietaire@demo.cavepro.test", name: "Propriétaire Démo", role: "owner" },
  { email: "sommelier@demo.cavepro.test", name: "Sommelier Démo", role: "sommelier" },
  { email: "serveur@demo.cavepro.test", name: "Serveur Démo", role: "server" },
] as const;

const WINES = [
  { producer: "Domaine des Tilleuls", appellation: "Chablis", colour: "white", year: 2021, priceCents: 4200 },
  { producer: "Château Lavande", cuvee: "Grand Vin", appellation: "Pauillac", colour: "red", year: 2015, priceCents: 18000 },
  { producer: "Clos du Moulin", appellation: "Bandol", colour: "rose", year: 2023, priceCents: 3500 },
  { producer: "Maison Perlée", cuvee: "Brut Réserve", appellation: "Champagne", colour: "white", year: null, priceCents: 7500 },
] as const;

async function main() {
  // Every step checks for itself, so a run interrupted halfway is completed by the next one.
  const [restaurant] = await db.select().from(organization).where(eq(organization.id, TENANT_ID));
  if (!restaurant) {
    await db.insert(organization).values({ id: TENANT_ID, name: "Restaurant Démo", slug: TENANT_ID, createdAt: new Date() });
  }

  for (const person of PEOPLE) {
    let [account] = await db.select().from(user).where(eq(user.email, person.email));
    if (!account) {
      await auth.api.signUpEmail({ body: { email: person.email, password: PASSWORD, name: person.name } });
      [account] = await db.select().from(user).where(eq(user.email, person.email));
    }
    const [membership] = await db
      .select()
      .from(member)
      .where(and(eq(member.organizationId, TENANT_ID), eq(member.userId, account!.id)));
    if (!membership) {
      await db.insert(member).values({
        id: crypto.randomUUID(),
        organizationId: TENANT_ID,
        userId: account!.id,
        role: person.role,
        createdAt: new Date(),
      });
    }
  }

  const ctx: TenantCtx = {
    userId: "seed",
    tenantId: TENANT_ID,
    roles: ["owner"],
    locale: "fr",
    timeZone: "Europe/Paris",
    requestId: "seed",
  };
  const existing = new Set((await listSkus(ctx)).map((sku) => sku.producer));
  let added = 0;
  for (const wine of WINES) {
    if (existing.has(wine.producer)) continue;
    const { wineId } = await createWine(ctx, {
      producer: wine.producer,
      cuvee: "cuvee" in wine ? wine.cuvee : undefined,
      appellation: wine.appellation,
      colour: wine.colour,
    });
    await addSku(ctx, { wineId: wineId as WineId, year: wine.year, formatMl: 750 as never, priceCents: wine.priceCents as never });
    added += 1;
  }
  console.log(`Demo restaurant ready: ${PEOPLE.length} people, ${added} wines added (${existing.size} already there)`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(closeDb);
