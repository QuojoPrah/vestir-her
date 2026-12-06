"use server";

import { randomBytes } from "node:crypto";
import { db } from "@/lib/database/client";
import { brandedEmail, sendEmail } from "@/lib/email/send";
import { clientFingerprint, rateLimit } from "@/lib/rate-limit";
import { newsletterSchema } from "@/lib/validation/schemas";

export type NewsletterState = { status: "idle" | "success" | "error"; message: string };

const DONE: NewsletterState = { status: "success", message: "Almost there — check your inbox to confirm your subscription." };

/**
 * Double opt-in sign-up. The response is identical whether the address is
 * new or already subscribed, so the form can't be used to discover who is on
 * the list.
 */
export async function subscribeToNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const parsed = newsletterSchema.safeParse({
    email: String(formData.get("email") ?? ""),
    company: String(formData.get("company") ?? ""),
  });
  if (!parsed.success) {
    if (parsed.error.issues.some((i) => i.path[0] === "company")) return DONE; // bot: pretend, store nothing
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check your email address." };
  }

  const limit = await rateLimit(`newsletter:${await clientFingerprint()}`, 5, 600);
  if (!limit.ok) return { status: "error", message: "Too many attempts. Please try again in a few minutes." };

  const { email } = parsed.data;
  const existing = await db.newsletterSubscriber.findUnique({ where: { email } });
  if (existing?.status === "SUBSCRIBED") return DONE;

  const subscriber = existing
    ? await db.newsletterSubscriber.update({ where: { id: existing.id }, data: { status: "PENDING", unsubscribedAt: null } })
    : await db.newsletterSubscriber.create({
        data: { email, token: randomBytes(24).toString("base64url"), source: "homepage" },
      });

  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const mail = brandedEmail({
    heading: "Confirm your subscription",
    body: "Tap the button below to receive Vestir Her new arrivals, exclusive offers and the latest styles. If you didn't sign up, ignore this email.",
    cta: { label: "Confirm subscription", url: `${base}/newsletter/confirm?token=${subscriber.token}` },
  });
  try {
    await sendEmail({ to: email, subject: "Confirm your Vestir Her subscription", ...mail });
  } catch (error) {
    console.error("[newsletter] confirmation email failed", error);
    return { status: "error", message: "We couldn't send the confirmation email right now. Please try again later." };
  }
  return DONE;
}
