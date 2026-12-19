/**
 * Creates a restaurant (one organization = one tenant) on the database in DATABASE_URL, production included.
 * Idempotent: an existing slug is left as it is (the script says so instead of changing it).
 *
 *   pnpm admin:create-restaurant --slug <slug> --name … [--locale fr] [--time-zone Europe/Paris]
 *
 * Then add people with `pnpm admin:create-user --restaurant <slug> …`. Needs DATABASE_URL.
 */
import { parseArgs } from "node:util";
import { db, organization } from "@cavepro/db";
import { defaultLocale, locales } from "@cavepro/i18n";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { announceDatabase, run, Slug } from "./cli";

const Input = z.object({
  slug: Slug,
  name: z.string().trim().min(1),
  locale: z.enum(locales).default(defaultLocale),
  timeZone: z
    .string()
    .refine((zone) => Intl.supportedValuesOf("timeZone").includes(zone) || zone === "UTC", "an IANA time zone, e.g. Europe/Paris")
    .default("Europe/Paris"),
});

run(async () => {
  const { values } = parseArgs({
    options: {
      slug: { type: "string" },
      name: { type: "string" },
      locale: { type: "string" },
      "time-zone": { type: "string" },
    },
  });
  const input = Input.parse({ ...values, timeZone: values["time-zone"] });
  announceDatabase();

  const [existing] = await db.select().from(organization).where(eq(organization.id, input.slug));
  if (existing) {
    console.log(`Restaurant "${input.slug}" already exists ("${existing.name}"): left unchanged`);
    return;
  }
  await db.insert(organization).values({
    id: input.slug,
    slug: input.slug,
    name: input.name,
    locale: input.locale,
    timeZone: input.timeZone,
    createdAt: new Date(),
  });
  console.log(`Restaurant "${input.slug}" created (${input.locale}, ${input.timeZone})`);
});
