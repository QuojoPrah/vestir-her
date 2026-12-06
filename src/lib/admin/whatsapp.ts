import "server-only";
import type { WhatsAppRequestStatus } from "@/generated/prisma/client";
import { db } from "@/lib/database/client";
import { AdminError, audit } from "./core";

export const WHATSAPP_STATUS_LABELS: Record<WhatsAppRequestStatus, string> = {
  LINK_OPENED: "Link opened (not confirmed)",
  IN_CONVERSATION: "Customer messaged",
  AVAILABILITY_CONFIRMED: "Availability confirmed",
  CONVERTED: "Converted to order",
  CANCELLED: "Cancelled",
  EXPIRED: "Expired",
};

/**
 * A request starts as LINK_OPENED: the customer opened WhatsApp with a
 * prepared message, but we can't know it was sent. Staff move it on only
 * after they actually see the message. "Converted" is set when an order is
 * created from the request (Milestone 5).
 */
export const WHATSAPP_TRANSITIONS: Record<WhatsAppRequestStatus, WhatsAppRequestStatus[]> = {
  LINK_OPENED: ["IN_CONVERSATION", "CANCELLED", "EXPIRED"],
  IN_CONVERSATION: ["AVAILABILITY_CONFIRMED", "CANCELLED"],
  AVAILABILITY_CONFIRMED: ["IN_CONVERSATION", "CANCELLED"],
  CONVERTED: [],
  CANCELLED: [],
  EXPIRED: [],
};

export async function changeWhatsAppStatus(actorId: string, id: string, expectedFrom: WhatsAppRequestStatus, to: WhatsAppRequestStatus) {
  if (!WHATSAPP_TRANSITIONS[expectedFrom].includes(to)) {
    throw new AdminError(`A request that is "${WHATSAPP_STATUS_LABELS[expectedFrom]}" can't be moved to "${WHATSAPP_STATUS_LABELS[to]}".`);
  }
  return db.$transaction(async (tx) => {
    const r = await tx.whatsAppOrderRequest.updateMany({ where: { id, status: expectedFrom }, data: { status: to, handledById: actorId } });
    if (r.count !== 1) throw new AdminError("Someone else just changed this request. Reload to see the latest.");
    await audit(tx, actorId, "whatsapp.status", "WhatsAppOrderRequest", id, { from: expectedFrom, to });
  });
}

export async function updateWhatsAppDetails(
  actorId: string,
  id: string,
  data: { customerName: string | null; phone: string | null; adminNote: string | null },
) {
  return db.$transaction(async (tx) => {
    await tx.whatsAppOrderRequest.update({ where: { id }, data: { ...data, handledById: actorId } });
    await audit(tx, actorId, "whatsapp.update", "WhatsAppOrderRequest", id);
  });
}
