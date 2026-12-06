// Point every test at the throwaway test database created in global-setup.ts.
import "dotenv/config";

const base = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL ?? "";
const url = new URL(base);
url.pathname = "/vestir_her_test";
process.env.DATABASE_URL = url.toString();
process.env.DIRECT_URL = url.toString();
process.env.AUTH_SECRET ??= "test-secret-test-secret-test-secret-123";
process.env.AUTH_URL = "http://localhost:3000";
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
(process.env as Record<string, string>).NODE_ENV = "test";
