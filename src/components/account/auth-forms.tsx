"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/shared/ui";
import { requestPasswordReset, resetPassword, signIn, signUp } from "@/lib/auth/client";
import { safeNext } from "@/lib/safe-redirect";
import { cn } from "@/lib/utils";

const input =
  "min-h-12 w-full border border-charcoal/20 bg-white/70 px-4 text-[0.95rem] text-charcoal placeholder:text-muted/60 focus:border-burgundy focus:outline-none aria-[invalid=true]:border-danger";

function Field({ label, id, hint, children }: { label: string; id: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[0.7rem] font-medium uppercase tracking-[0.14em] text-charcoal">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

function PasswordInput(props: ComponentProps<"input">) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input {...props} type={show ? "text" : "password"} className={cn(input, "pr-12")} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted hover:text-charcoal"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="h-4 w-4" strokeWidth={1.5} /> : <Eye className="h-4 w-4" strokeWidth={1.5} />}
      </button>
    </div>
  );
}

function Alert({ tone, children }: { tone: "error" | "success"; children: ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : "status"} className={cn("border px-4 py-3 text-sm", tone === "error" ? "border-danger/30 bg-danger/5 text-danger" : "border-success/30 bg-success/5 text-success")}>
      {children}
    </p>
  );
}

function useSubmit() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(fn: () => Promise<{ error?: { message?: string } | null } | void>) {
    setPending(true);
    setError(null);
    try {
      const res = await fn();
      if (res && res.error) setError(res.error.message ?? "Something went wrong. Please try again.");
      return !(res && res.error);
    } catch {
      setError("We couldn't reach the server. Check your connection and try again.");
      return false;
    } finally {
      setPending(false);
    }
  }
  return { pending, error, setError, run };
}

export function LoginForm() {
  const next = safeNext(useSearchParams().get("next"));
  const { pending, error, run } = useSubmit();

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ok = await run(() => signIn.email({ email: String(f.get("email")), password: String(f.get("password")) }));
    // Full page load: prefetched pages were rendered for a signed-out visitor.
    if (ok) window.location.assign(next);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error && <Alert tone="error">{error === "Invalid email or password" ? "That email and password don't match. Please try again." : error}</Alert>}
      <Field label="Email" id="email">
        <input id="email" name="email" type="email" autoComplete="email" required className={input} />
      </Field>
      <Field label="Password" id="password">
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </Field>
      <div className="flex justify-end">
        <Link href="/account/forgot-password" className="link-underline text-sm text-burgundy">
          Forgot your password?
        </Link>
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-center text-sm text-muted">
        New to Vestir Her?{" "}
        <Link href={`/account/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-burgundy underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm() {
  const next = safeNext(useSearchParams().get("next"));
  const { pending, error, setError, run } = useSubmit();

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 10) return setError("Your password needs at least 10 characters.");
    const phone = String(f.get("phone") ?? "").trim();
    const ok = await run(() =>
      signUp.email({
        name: String(f.get("name")).trim(),
        email: String(f.get("email")).trim(),
        password,
        ...(phone ? { phone } : {}),
      }),
    );
    // Full page load: prefetched pages were rendered for a signed-out visitor.
    if (ok) window.location.assign(next);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="Full name" id="name">
        <input id="name" name="name" autoComplete="name" required minLength={2} maxLength={80} className={input} />
      </Field>
      <Field label="Email" id="email">
        <input id="email" name="email" type="email" autoComplete="email" required className={input} />
      </Field>
      <Field label="Phone (optional)" id="phone" hint="For delivery updates, e.g. 024 123 4567.">
        <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" className={input} />
      </Field>
      <Field label="Password" id="password" hint="At least 10 characters.">
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={10} />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Creating your account…" : "Create account"}
      </Button>
      <p className="text-center text-xs leading-relaxed text-muted">
        By creating an account you agree to our{" "}
        <Link href="/legal/terms" className="underline underline-offset-2">Terms</Link> and{" "}
        <Link href="/legal/privacy" className="underline underline-offset-2">Privacy Policy</Link>.
      </p>
      <p className="text-center text-sm text-muted">
        Already have an account?{" "}
        <Link href="/account/login" className="text-burgundy underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotPasswordForm() {
  const { pending, error, run } = useSubmit();
  const [sent, setSent] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email")).trim();
    const ok = await run(() => requestPasswordReset({ email, redirectTo: "/account/reset-password" }));
    if (ok) setSent(true);
  }

  if (sent) {
    return <Alert tone="success">If an account exists for that email, we&apos;ve sent a link to reset your password. It expires in one hour.</Alert>;
  }
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="Email" id="email">
        <input id="email" name="email" type="email" autoComplete="email" required className={input} />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Sending…" : "Send reset link"}
      </Button>
      <p className="text-center text-sm">
        <Link href="/account/login" className="text-burgundy underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const params = useSearchParams();
  const token = params.get("token");
  const linkError = params.get("error");
  const router = useRouter();
  const { pending, error, setError, run } = useSubmit();

  if (!token || linkError) {
    return (
      <div className="space-y-5">
        <Alert tone="error">This reset link is invalid or has expired.</Alert>
        <Link href="/account/forgot-password" className="text-sm text-burgundy underline-offset-4 hover:underline">
          Request a new link
        </Link>
      </div>
    );
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password.length < 10) return setError("Your password needs at least 10 characters.");
    if (password !== String(f.get("confirm"))) return setError("The passwords don't match.");
    const ok = await run(() => resetPassword({ newPassword: password, token: token! }));
    if (ok) router.replace("/account/login?reset=1");
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <Field label="New password" id="password" hint="At least 10 characters.">
        <PasswordInput id="password" name="password" autoComplete="new-password" required minLength={10} />
      </Field>
      <Field label="Confirm new password" id="confirm">
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required minLength={10} />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}

export function ResetNotice() {
  return useSearchParams().get("reset") ? <Alert tone="success">Your password has been changed. Please sign in.</Alert> : null;
}
