import "dotenv/config";
import { execSync } from "node:child_process";
import { Client } from "pg";

/** Recreates the vestir_her_test database, applies migrations and seeds it. */
export default async function setup() {
  const base = new URL(process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL ?? "");
  const admin = new URL(base);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  await client.query(`SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = 'vestir_her_test' AND pid <> pg_backend_pid()`);
  await client.query("DROP DATABASE IF EXISTS vestir_her_test");
  await client.query("CREATE DATABASE vestir_her_test");
  await client.end();

  const test = new URL(base);
  test.pathname = "/vestir_her_test";
  const env = { ...process.env, DATABASE_URL: test.toString(), DIRECT_URL: test.toString(), SEED_DEMO_PRODUCTS: "true" };
  execSync("npx prisma migrate deploy", { env, stdio: "pipe" });
  execSync("npx tsx prisma/seed.ts", { env, stdio: "pipe" });
}
