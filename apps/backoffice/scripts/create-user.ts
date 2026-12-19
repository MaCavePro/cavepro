/**
 * Creates a real account and gives it a role in a restaurant, on the database in DATABASE_URL (production included).
 * The restaurant must exist: create it first with `pnpm admin:create-restaurant`. Idempotent: an existing account keeps its password,
 * an existing membership keeps its role (the script says so instead of changing it).
 *
 *   printf '%s' "$PASSWORD" | pnpm admin:create-user --email … --name … --restaurant <slug> [--role owner]
 *
 * The password is read from stdin (typed without echo when stdin is a terminal), never from arguments,
 * so it stays out of shell history and `ps`. Needs DATABASE_URL, BETTER_AUTH_SECRET and BETTER_AUTH_URL.
 */
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { auth } from "@cavepro/auth";
import { db, member, organization, user } from "@cavepro/db";
import { roles } from "@cavepro/platform/permissions";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { announceDatabase, run, Slug } from "./cli";

const MIN_PASSWORD_LENGTH = 12;

const Input = z.object({
  email: z.email().transform((email) => email.toLowerCase()),
  name: z.string().trim().min(1),
  restaurant: Slug,
  role: z.enum(Object.keys(roles) as [keyof typeof roles, ...(keyof typeof roles)[]]).default("owner"),
});

async function readPassword(): Promise<string> {
  if (!process.stdin.isTTY) {
    let text = "";
    for await (const chunk of process.stdin) text += chunk;
    return text.replace(/\r?\n$/, "");
  }
  // Interactive: prompt without echoing what is typed.
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput.bind(rl);
  let muted = false;
  (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s) => {
    if (!muted) write(s);
  };
  const answer = new Promise<string>((resolve) => rl.question("Mot de passe : ", resolve));
  muted = true;
  const password = await answer;
  rl.close();
  process.stdout.write("\n");
  return password;
}

run(async () => {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      name: { type: "string" },
      restaurant: { type: "string" },
      role: { type: "string" },
    },
  });
  const input = Input.parse(values);
  announceDatabase();

  const [restaurant] = await db.select().from(organization).where(eq(organization.id, input.restaurant));
  if (!restaurant) {
    throw new Error(`Restaurant "${input.restaurant}" does not exist: create it with pnpm admin:create-restaurant`);
  }

  let [account] = await db.select().from(user).where(eq(user.email, input.email));
  if (account) {
    console.log(`Account ${account.id} already exists: password left unchanged`);
  } else {
    const password = await readPassword();
    if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    await auth.api.signUpEmail({ body: { email: input.email, password, name: input.name } });
    [account] = await db.select().from(user).where(eq(user.email, input.email));
    if (!account) throw new Error("Sign-up did not create the account");
    console.log(`Account ${account.id} created`);
  }

  const [membership] = await db
    .select()
    .from(member)
    .where(and(eq(member.organizationId, input.restaurant), eq(member.userId, account.id)));
  if (!membership) {
    await db.insert(member).values({
      id: crypto.randomUUID(),
      organizationId: input.restaurant,
      userId: account.id,
      role: input.role,
      createdAt: new Date(),
    });
    console.log(`Role "${input.role}" given in "${input.restaurant}"`);
  } else if (membership.role !== input.role) {
    console.log(`Already "${membership.role}" in "${input.restaurant}": role left unchanged`);
  } else {
    console.log(`Already "${input.role}" in "${input.restaurant}"`);
  }
});
