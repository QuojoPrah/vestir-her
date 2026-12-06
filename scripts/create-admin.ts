/**
 * Creates the first administrator, or changes an existing account's role.
 *
 *   npm run admin:create                      (asks for the details)
 *   ADMIN_EMAIL=… ADMIN_NAME=… ADMIN_PASSWORD=… ADMIN_ROLE=OWNER npm run admin:create
 *
 * Roles: OWNER (full access), ADMIN, STAFF. The password is hashed with Better
 * Auth's own hasher, so the account signs in through the normal login page.
 * Run it from a trusted machine against the target database; it never runs
 * as part of a deploy.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../src/generated/prisma/client";

const ROLES = ["OWNER", "ADMIN", "STAFF"] as const;
type TeamRole = (typeof ROLES)[number];

async function ask(rl: ReturnType<typeof createInterface>, q: string, fallback?: string) {
  const a = (await rl.question(`${q}${fallback ? ` (${fallback})` : ""}: `)).trim();
  return a || fallback || "";
}

async function main() {
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL! }) });
  const rl = createInterface({ input: stdin, output: stdout });
  try {
    const email = (process.env.ADMIN_EMAIL || (await ask(rl, "Email"))).toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error("A valid email is required.");
    const role = (process.env.ADMIN_ROLE || (await ask(rl, "Role (OWNER, ADMIN, STAFF)", "OWNER"))).toUpperCase() as TeamRole;
    if (!ROLES.includes(role)) throw new Error(`Role must be one of ${ROLES.join(", ")}.`);

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) {
      await db.user.update({ where: { id: existing.id }, data: { role } });
      await db.session.deleteMany({ where: { userId: existing.id } }); // re-login picks up the new role
      console.log(`Updated ${email}: role is now ${role}. Existing sessions were signed out.`);
      return;
    }

    const name = process.env.ADMIN_NAME || (await ask(rl, "Name"));
    const password = process.env.ADMIN_PASSWORD || (await ask(rl, "Password (min 10 characters)"));
    if (name.length < 2) throw new Error("Name is required.");
    if (password.length < 10 || password.length > 128) throw new Error("Password must be 10–128 characters.");

    const userId = randomUUID();
    await db.$transaction([
      db.user.create({ data: { id: userId, name, email, emailVerified: true, role } }),
      db.account.create({
        data: { id: randomUUID(), userId, accountId: userId, providerId: "credential", password: await hashPassword(password) },
      }),
    ]);
    console.log(`Created ${role} account for ${email}. Sign in at /account/login, then open /admin.`);
  } finally {
    rl.close();
    await db.$disconnect();
  }
}

main().catch((e) => {
  console.error(`✖ ${e instanceof Error ? e.message : e}`);
  process.exitCode = 1;
});
