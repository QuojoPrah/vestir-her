"use server";

import { z } from "zod";

export type NewsletterState = { status: "idle" | "success" | "error"; message: string };

const schema = z.object({
  email: z.email("Please enter a valid email address.").max(254).transform((e) => e.trim().toLowerCase()),
  company: z.string().max(0).optional(),
});

export async function subscribeToNewsletter(_prev: NewsletterState, formData: FormData): Promise<NewsletterState> {
  const parsed = schema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    company: String(formData.get("company") ?? ""),
  });

  if (!parsed.success) {
    // A filled honeypot is a bot: answer as if it worked, store nothing.
    if (parsed.error.issues.some((i) => i.path[0] === "company")) {
      return { status: "success", message: "Thank you — you're on the list." };
    }
    return { status: "error", message: parsed.error.issues[0]?.message ?? "Please check your email address." };
  }

  // MILESTONE 2: persist to NewsletterSubscriber (with double opt-in email) and
  // rate-limit by IP. Until the database exists nothing is stored, so say so.
  return { status: "success", message: "Thank you! Newsletter sign-ups open at launch — your address was not saved yet." };
}
