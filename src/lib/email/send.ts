import "server-only";
import { localSmokeTest } from "@/lib/env";
import { Resend } from "resend";

type Mail = { to: string; subject: string; html: string; text: string };

let client: Resend | null | undefined;

function getClient() {
  if (client === undefined) client = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
  return client;
}

/**
 * Sends a transactional email through Resend. Without RESEND_API_KEY (local
 * development) the email is printed to the server log instead, so flows such
 * as password reset can still be tested. In production a missing key is an
 * error, never a silent skip.
 */
export async function sendEmail(mail: Mail): Promise<{ delivered: boolean }> {
  const resend = getClient();
  if (!resend) {
    if (process.env.NODE_ENV === "production" && !localSmokeTest()) throw new Error("RESEND_API_KEY is not configured");
    console.info(`\n[email:dev] To: ${mail.to}\nSubject: ${mail.subject}\n${mail.text}\n`);
    return { delivered: false };
  }
  const { error } = await resend.emails.send({
    from: process.env.EMAIL_FROM ?? "Vestir Her <onboarding@resend.dev>",
    to: mail.to,
    subject: mail.subject,
    html: mail.html,
    text: mail.text,
  });
  if (error) throw new Error(`Email could not be sent: ${error.message}`);
  return { delivered: true };
}

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Minimal branded layout; full templates arrive with order emails (Milestone 5). */
export function brandedEmail({ heading, body, cta }: { heading: string; body: string; cta?: { label: string; url: string } }) {
  const button = cta
    ? `<p style="margin:32px 0"><a href="${escape(cta.url)}" style="background:#6f102b;color:#fff9f0;padding:14px 28px;text-decoration:none;font:600 12px/1 Arial,sans-serif;letter-spacing:2px;text-transform:uppercase">${escape(cta.label)}</a></p>`
    : "";
  const html = `<!doctype html><html><body style="margin:0;background:#fff9f0;padding:32px 16px;font-family:Georgia,serif;color:#242124">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4d8c7"><tr><td style="padding:40px">
<p style="margin:0 0 28px;font:500 20px/1 Georgia,serif;letter-spacing:6px;color:#6f102b">VESTIR HER</p>
<h1 style="font:400 28px/1.2 Georgia,serif;margin:0 0 16px">${escape(heading)}</h1>
<p style="font:15px/1.6 Arial,sans-serif;color:#4a4448;margin:0">${escape(body)}</p>${button}
<p style="font:12px/1.6 Arial,sans-serif;color:#8a8086;margin:32px 0 0">Vestir Her · Accra, Ghana</p>
</td></tr></table></body></html>`;
  const text = `${heading}\n\n${body}${cta ? `\n\n${cta.label}: ${cta.url}` : ""}\n\nVestir Her · Accra, Ghana`;
  return { html, text };
}
