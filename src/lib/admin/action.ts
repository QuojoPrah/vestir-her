import "server-only";
import { refresh } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { AuthorizationError, requirePermission } from "@/lib/auth/session";
import type { Permission } from "@/lib/auth/permissions";
import { fieldErrors } from "@/lib/validation/common";
import { AdminError } from "./core";

/** What every admin form action returns to useActionState. */
export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> };
export const idle: FormState = {};

/**
 * Runs an admin mutation: checks the permission on the server (never trusting
 * that the page hid the button), and turns rule violations into messages.
 * Unexpected errors are logged and shown generically.
 */
export async function adminAction(permission: Permission, fn: (actorId: string) => Promise<FormState | void>): Promise<FormState> {
  try {
    const session = await requirePermission(permission);
    const result = (await fn(session.user.id)) ?? { ok: true, message: "Saved." };
    if (result.ok) refresh(); // re-render the admin page with the saved data
    return result;
  } catch (error) {
    unstable_rethrow(error); // redirect() and notFound() work by throwing
    if (error instanceof AuthorizationError) return { message: "You don't have permission to do that." };
    if (error instanceof AdminError) return { message: error.message, errors: error.field ? { [error.field]: error.message } : undefined };
    if (error instanceof z.ZodError) return { message: "Please check the highlighted fields.", errors: fieldErrors(error) };
    console.error("[admin]", error);
    return { message: "Something went wrong and nothing was saved. Please try again." };
  }
}

/** For actions that don't save anything (e.g. signing an upload). */
export async function allowed(permission: Permission): Promise<boolean> {
  try {
    await requirePermission(permission);
    return true;
  } catch {
    return false;
  }
}

/** FormData → plain object, keeping repeated keys (checkbox groups) as arrays. */
export function formObject(form: FormData, arrays: string[] = []): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const all = form.getAll(key).map((v) => (typeof v === "string" ? v : ""));
    out[key] = arrays.includes(key) ? all : all[0];
  }
  for (const key of arrays) out[key] ??= [];
  return out;
}
