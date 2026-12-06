import "server-only";
import { db } from "@/lib/database/client";

const TOKEN = /^[A-Za-z0-9_-]{20,64}$/;

export async function confirmSubscription(token: string | undefined) {
  if (!token || !TOKEN.test(token)) return false;
  const result = await db.newsletterSubscriber.updateMany({
    where: { token, status: { not: "UNSUBSCRIBED" } },
    data: { status: "SUBSCRIBED", confirmedAt: new Date() },
  });
  return result.count === 1;
}

export async function unsubscribe(token: string | undefined) {
  if (!token || !TOKEN.test(token)) return false;
  const result = await db.newsletterSubscriber.updateMany({
    where: { token },
    data: { status: "UNSUBSCRIBED", unsubscribedAt: new Date() },
  });
  return result.count === 1;
}
