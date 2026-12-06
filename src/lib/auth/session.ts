import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";
import { can, isTeamMember, type Permission } from "./permissions";

/** The current session, or null. Request-time: render it inside <Suspense>. */
export const getSession = cache(async () => {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch {
    return null;
  }
});

export type Session = NonNullable<Awaited<ReturnType<typeof getSession>>>;

export function roleOf(session: Session | null): string | undefined {
  return (session?.user as { role?: string } | undefined)?.role;
}

/** Pages: send signed-out visitors to sign in, then back. */
export async function requireUser(returnTo = "/account") {
  const session = await getSession();
  if (!session) redirect(`/account/login?next=${encodeURIComponent(returnTo)}`);
  return session;
}

/** Admin pages: signed-out → sign in; signed-in without access → 404-like redirect home. */
export async function requireTeamPage(permission: Permission = "dashboard:view", returnTo = "/admin") {
  const session = await getSession();
  if (!session) redirect(`/account/login?next=${encodeURIComponent(returnTo)}`);
  if (!isTeamMember(roleOf(session)) || !can(roleOf(session), permission)) redirect("/");
  return session;
}

export class AuthorizationError extends Error {
  constructor(message = "You are not allowed to do that.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/** Server actions and route handlers: throws unless the user has the permission. */
export async function requirePermission(permission: Permission) {
  const session = await getSession();
  if (!session || !can(roleOf(session), permission)) throw new AuthorizationError();
  return session;
}
