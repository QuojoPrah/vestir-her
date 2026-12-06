import "server-only";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { getSession } from "@/lib/auth/session";
import { getCartCount, getCartView, mergeGuestCart, type CartOwner } from "./service";

/**
 * Connects the cart service to the current request: signed-in customers use
 * their account's cart; guests are identified by a random, httpOnly cookie.
 * Cookies can only be written in server actions and route handlers, so only
 * `ownerForWrite` creates one.
 */
export const CART_COOKIE = "vh_cart";
const TOKEN = /^[A-Za-z0-9_-]{43}$/;

async function guestToken(): Promise<string | null> {
  const value = (await cookies()).get(CART_COOKIE)?.value;
  return value && TOKEN.test(value) ? value : null;
}

/** For rendering: never creates anything. Merges a guest bag after sign-in. */
export async function ownerForRead(): Promise<CartOwner | null> {
  const [session, token] = await Promise.all([getSession(), guestToken()]);
  if (session) {
    if (token) await mergeGuestCart(session.user.id, token);
    return { userId: session.user.id };
  }
  return token ? { guestToken: token } : null;
}

/** For server actions: creates a guest token cookie on first use. */
export async function ownerForWrite(): Promise<CartOwner> {
  const [session, token] = await Promise.all([getSession(), guestToken()]);
  const jar = await cookies();
  if (session) {
    if (token) {
      await mergeGuestCart(session.user.id, token);
      jar.delete(CART_COOKIE);
    }
    return { userId: session.user.id };
  }
  if (token) return { guestToken: token };
  const fresh = randomBytes(32).toString("base64url");
  jar.set(CART_COOKIE, fresh, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return { guestToken: fresh };
}

export async function currentCart() {
  const owner = await ownerForRead();
  return owner ? getCartView(owner) : { lines: [], count: 0, subtotal: 0, hasIssues: false };
}

export async function currentCartCount() {
  const owner = await ownerForRead();
  return owner ? getCartCount(owner) : 0;
}
