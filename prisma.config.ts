import "dotenv/config";
import { defineConfig } from "prisma/config";

// CLI commands (migrate, studio, seed) use the direct, non-pooled connection.
// The app itself connects with DATABASE_URL through src/lib/database/client.ts.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
