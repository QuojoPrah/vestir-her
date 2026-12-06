import "server-only";
import { z } from "zod";

/**
 * Server environment, validated once at startup (see src/instrumentation.ts).
 * Required variables fail fast with a readable message instead of surfacing
 * later as a confusing runtime error.
 */
const optional = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v ? v : undefined));

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  // Required
  DATABASE_URL: z.string().url("DATABASE_URL must be a postgres connection URL"),
  AUTH_SECRET: z.string().min(32, "AUTH_SECRET must be at least 32 characters (openssl rand -base64 32)"),
  // Required in production, defaulted locally
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  AUTH_URL: optional,
  // Optional until their milestone
  DIRECT_URL: optional,
  WHATSAPP_BUSINESS_NUMBER: optional,
  PAYSTACK_SECRET_KEY: optional,
  NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY: optional,
  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  RESEND_API_KEY: optional,
  EMAIL_FROM: optional,
  NEXT_PUBLIC_GA_ID: optional,
  NEXT_PUBLIC_META_PIXEL_ID: optional,
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  • ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${lines.join("\n")}\nSee .env.example.`);
  }
  const env = parsed.data;
  if (env.NODE_ENV === "production" && !localSmokeTest() && env.NEXT_PUBLIC_APP_URL.startsWith("http://localhost")) {
    throw new Error("NEXT_PUBLIC_APP_URL must be set to the public site URL in production.");
  }
  cached = env;
  return env;
}

/**
 * `LOCAL_PRODUCTION_SMOKE_TEST=1` lets `next start` run on this machine with
 * localhost URLs and console email, for checking a production build. Never set
 * it on a deployed environment.
 */
export function localSmokeTest(): boolean {
  return process.env.LOCAL_PRODUCTION_SMOKE_TEST === "1" && process.env.VERCEL_ENV !== "production";
}
