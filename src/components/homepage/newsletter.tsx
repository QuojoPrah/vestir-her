"use client";

import { useActionState } from "react";
import { subscribeToNewsletter, type NewsletterState } from "@/actions/newsletter";
import { Button, Container } from "@/components/shared/ui";
import { cn } from "@/lib/utils";

const initial: NewsletterState = { status: "idle", message: "" };

export function Newsletter() {
  const [state, action, pending] = useActionState(subscribeToNewsletter, initial);

  return (
    <section className="bg-beige py-20 sm:py-24" aria-labelledby="newsletter-title">
      <Container className="max-w-3xl text-center">
        <p className="eyebrow text-burgundy">The Vestir Her list</p>
        <h2 id="newsletter-title" className="mt-4 text-4xl sm:text-5xl">
          Be the First to Know.
        </h2>
        <p className="mx-auto mt-4 max-w-lg text-[0.95rem] leading-relaxed text-muted">
          Get updates on new arrivals, exclusive offers, and the latest styles.
        </p>
        <form action={action} className="mx-auto mt-10 flex max-w-xl flex-col gap-3 sm:flex-row" noValidate>
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            placeholder="Your email address"
            aria-invalid={state.status === "error"}
            aria-describedby="newsletter-status"
            className="min-h-12 flex-1 border border-charcoal/25 bg-ivory px-5 text-sm text-charcoal placeholder:text-muted/70 focus:border-burgundy focus:outline-none"
          />
          {/* Honeypot: real visitors never see or fill this field. */}
          <input type="text" name="company" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
          <Button type="submit" disabled={pending}>
            {pending ? "Subscribing…" : "Subscribe"}
          </Button>
        </form>
        <p
          id="newsletter-status"
          role="status"
          className={cn("mt-4 min-h-5 text-sm", state.status === "error" ? "text-danger" : "text-success")}
        >
          {state.message}
        </p>
        <p className="mt-2 text-xs text-muted">You can unsubscribe at any time. We never share your email.</p>
      </Container>
    </section>
  );
}
