import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/lib/database/client";
import { brandedEmail, sendEmail } from "@/lib/email/send";
import { normaliseGhanaPhone } from "@/lib/validation/common";

function cleanPhone(phone: unknown) {
  if (phone == null || phone === "") return null;
  const normalised = typeof phone === "string" ? normaliseGhanaPhone(phone) : null;
  if (!normalised) throw new APIError("BAD_REQUEST", { message: "Enter a valid Ghana phone number, e.g. 024 123 4567." });
  return normalised;
}

/**
 * Better Auth: email + password, database sessions (revocable), password
 * reset, email verification and rate limiting. `role` is a server-only field:
 * sign-up can never set it, and the create hook forces CUSTOMER as well.
 */
export const auth = betterAuth({
  appName: "Vestir Her",
  baseURL: process.env.AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL,
  secret: process.env.AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    maxPasswordLength: 128,
    autoSignIn: true,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      const mail = brandedEmail({
        heading: "Reset your password",
        body: "We received a request to reset the password for your Vestir Her account. This link expires in one hour. If you didn't ask for this, you can ignore this email.",
        cta: { label: "Choose a new password", url },
      });
      await sendEmail({ to: user.email, subject: "Reset your Vestir Her password", ...mail });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      const mail = brandedEmail({
        heading: "Confirm your email",
        body: "Welcome to Vestir Her. Please confirm your email address so we can send your order updates.",
        cta: { label: "Confirm email", url },
      });
      await sendEmail({ to: user.email, subject: "Confirm your email — Vestir Her", ...mail });
    },
  },
  user: {
    additionalFields: {
      phone: { type: "string", required: false, input: true },
      // Never accepted from the client (input: false); changed only by the
      // create-admin script or an OWNER in the admin dashboard.
      role: { type: "string", required: false, defaultValue: "CUSTOMER", input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // Never trust client input for anything but name/email/phone.
        before: async (user) => ({ data: { ...user, role: "CUSTOMER", phone: cleanPhone((user as { phone?: unknown }).phone) } }),
      },
      update: {
        before: async (user) => ("phone" in user ? { data: { ...user, phone: cleanPhone((user as { phone?: unknown }).phone) } } : { data: user }),
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
    cookieCache: { enabled: true, maxAge: 60 * 5 },
  },
  rateLimit: {
    enabled: process.env.NODE_ENV === "production" || process.env.AUTH_RATE_LIMIT === "on",
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 8 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 300, max: 3 },
    },
  },
  advanced: { useSecureCookies: process.env.NODE_ENV === "production" },
  plugins: [nextCookies()],
});

export type AuthSession = typeof auth.$Infer.Session;
