"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import { createContext, use, useActionState, useState, useTransition, type FormEvent, type ReactNode } from "react";
import type { FormState } from "@/lib/admin/action";
import { cn } from "@/lib/utils";

type Action = (prev: FormState, form: FormData) => Promise<FormState>;
const FormContext = createContext<{ state: FormState; pending: boolean }>({ state: {}, pending: false });

/**
 * Wraps an admin server action. Submits through a transition instead of
 * <form action> so fields keep what was typed when validation fails.
 */
export function AdminForm({
  action,
  children,
  submitLabel = "Save changes",
  className,
  footer,
  confirm,
  submitVariant = "primary",
}: {
  submitVariant?: "primary" | "secondary";
  action: Action;
  children: ReactNode;
  submitLabel?: string | null;
  className?: string;
  footer?: ReactNode;
  confirm?: string;
}) {
  const [state, dispatch, pending] = useActionState(action, {});
  const [, start] = useTransition();
  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (confirm && !window.confirm(confirm)) return;
    const data = new FormData(e.currentTarget);
    start(() => dispatch(data));
  }
  return (
    <FormContext value={{ state, pending }}>
      <form onSubmit={onSubmit} className={cn("space-y-6", className)} noValidate>
        {children}
        <FormMessage />
        {(submitLabel || footer) && (
          <div className="flex flex-wrap items-center gap-3">
            {submitLabel && <SubmitButton variant={submitVariant}>{submitLabel}</SubmitButton>}
            {footer}
          </div>
        )}
      </form>
    </FormContext>
  );
}

export function useAdminForm() {
  return use(FormContext);
}

export function SubmitButton({ children, className, variant = "primary" }: { children: ReactNode; className?: string; variant?: "primary" | "secondary" }) {
  const { pending } = useAdminForm();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "inline-flex min-h-11 items-center justify-center px-6 text-[0.7rem] font-medium uppercase tracking-[0.16em] disabled:opacity-50",
        variant === "primary" ? "bg-burgundy text-ivory hover:bg-wine" : "border border-charcoal/25 text-charcoal hover:border-charcoal",
        className,
      )}
    >
      {pending ? "Saving…" : children}
    </button>
  );
}

export function FormMessage() {
  const { state } = useAdminForm();
  if (!state.message) return null;
  return <Notice tone={state.ok ? "success" : "error"}>{state.message}</Notice>;
}

export function Notice({ tone, children }: { tone: "success" | "error" | "info"; children: ReactNode }) {
  const Icon = tone === "success" ? CheckCircle2 : AlertCircle;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2 border px-4 py-3 text-sm",
        tone === "success" && "border-success/30 bg-success/5 text-success",
        tone === "error" && "border-danger/30 bg-danger/5 text-danger",
        tone === "info" && "border-gold/40 bg-gold/10 text-charcoal",
      )}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
      <span>{children}</span>
    </p>
  );
}


/** Label + control + hint + the server's error for `name`. */
export function Field({ label, name, hint, children, className }: { label: string; name: string; hint?: string; children: ReactNode; className?: string }) {
  const { state } = useAdminForm();
  const error = state.errors?.[name];
  return (
    <div className={cn("space-y-1.5 [&[data-invalid]_input]:border-danger [&[data-invalid]_select]:border-danger [&[data-invalid]_textarea]:border-danger", className)} data-invalid={error ? "" : undefined}>
      <label htmlFor={name} className="block text-[0.68rem] font-medium uppercase tracking-[0.12em] text-charcoal">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="text-xs text-danger">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted">{hint}</p>
      )}
    </div>
  );
}

export function Toggle({ name, label, defaultChecked, hint }: { name: string; label: string; defaultChecked?: boolean; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-sm text-charcoal">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 accent-burgundy" />
      <span>
        {label}
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

/** A button that runs an action without a form (delete, approve, move…). */
export function ActionButton({
  action,
  children,
  confirm,
  className,
  variant = "secondary",
}: {
  action: () => Promise<FormState>;
  children: ReactNode;
  confirm?: string;
  className?: string;
  variant?: "secondary" | "danger" | "primary" | "link";
}) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<FormState | null>(null);
  return (
    <span className="inline-flex flex-col gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          start(async () => setResult(await action()));
        }}
        className={cn(
          "inline-flex min-h-9 items-center justify-center gap-1.5 px-3 text-xs font-medium transition-colors disabled:opacity-50",
          variant === "secondary" && "border border-charcoal/20 text-charcoal hover:border-charcoal",
          variant === "danger" && "border border-danger/40 text-danger hover:bg-danger hover:text-white",
          variant === "primary" && "bg-burgundy text-ivory hover:bg-wine",
          variant === "link" && "min-h-0 px-0 text-burgundy underline-offset-4 hover:underline",
          className,
        )}
      >
        {pending ? "Working…" : children}
      </button>
      {result?.message && !result.ok && <span role="alert" className="text-xs text-danger">{result.message}</span>}
    </span>
  );
}
