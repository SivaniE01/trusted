/**
 * Creates the first admin from ADMIN_EMAIL and ADMIN_PASSWORD: `pnpm admin:create`.
 * Running it again resets that account's password and admin rights, so it also recovers a lost login.
 */
import { randomUUID } from "node:crypto";
import { config } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient } from "../lib/generated/prisma/client";

config({ path: ".env.local" });
config();

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set (see .env.example).");
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD (see .env.example).");
  if (password.length < 10) throw new Error("ADMIN_PASSWORD needs at least 10 characters.");

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const hash = await hashPassword(password);
    const admin = { role: "ADMIN" as const, emailVerified: true, disabled: false };
    const user = await db.user.upsert({
      where: { email },
      create: { id: randomUUID(), email, name: "Admin", ...admin },
      update: admin,
    });
    const account = await db.account.findFirst({ where: { userId: user.id, providerId: "credential" } });
    if (account) {
      await db.account.update({ where: { id: account.id }, data: { password: hash } });
    } else {
      await db.account.create({
        data: { id: randomUUID(), userId: user.id, accountId: user.id, providerId: "credential", password: hash },
      });
    }
    /* anyone signed in with the old password has to sign in again */
    await db.session.deleteMany({ where: { userId: user.id } });
    console.log(`Admin ready: ${email}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
