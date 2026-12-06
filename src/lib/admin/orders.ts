import "server-only";
import type { OrderStatus } from "@/generated/prisma/client";
import { db } from "@/lib/database/client";
import { AdminError, audit, type Tx } from "./core";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING_PAYMENT: "Awaiting payment",
  PAID: "Paid",
  PROCESSING: "Being prepared",
  READY_FOR_DISPATCH: "Ready for dispatch / pickup",
  SHIPPED: "Out for delivery",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
  REFUNDED: "Refunded",
};

/**
 * What staff may move an order to by hand. "Paid" is never set here: it only
 * comes from verified payments (Milestone 5). Cancelling a paid order needs a
 * refund, which is also handled with payments.
 */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING_PAYMENT: ["CANCELLED"],
  PAID: ["PROCESSING"],
  PROCESSING: ["READY_FOR_DISPATCH", "SHIPPED"],
  READY_FOR_DISPATCH: ["SHIPPED", "DELIVERED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
  REFUNDED: [],
};

/** Gives held stock back when an unpaid order is cancelled or expires. Idempotent. */
export async function releaseReservation(tx: Tx, orderId: string, actorId: string | null, reason: string) {
  const order = await tx.order.findUnique({
    where: { id: orderId },
    select: { stockCommittedAt: true, stockReleasedAt: true, items: { select: { variantId: true, quantity: true } } },
  });
  if (!order || order.stockCommittedAt || order.stockReleasedAt) return false;
  for (const item of order.items) {
    if (!item.variantId) continue;
    const updated = await tx.$executeRaw`
      UPDATE "ProductVariant" SET "stockReserved" = "stockReserved" - ${item.quantity}, "updatedAt" = now()
      WHERE id = ${item.variantId} AND "stockReserved" >= ${item.quantity}`;
    if (updated === 1) {
      await tx.inventoryTransaction.create({
        data: { variantId: item.variantId, type: "RELEASE", reservedDelta: -item.quantity, orderId, note: reason, createdById: actorId },
      });
    }
  }
  await tx.order.update({ where: { id: orderId }, data: { stockReleasedAt: new Date() } });
  return true;
}

export type StatusChange = {
  to: OrderStatus;
  note?: string;
  courier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
};

export async function changeOrderStatus(actorId: string, orderId: string, expectedFrom: OrderStatus, change: StatusChange) {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, select: { status: true, orderNumber: true, email: true, firstName: true } });
    if (!order) throw new AdminError("This order no longer exists.");
    if (order.status !== expectedFrom) throw new AdminError(`Someone else just changed this order to "${ORDER_STATUS_LABELS[order.status]}". Reload to see the latest.`);
    if (!ORDER_TRANSITIONS[order.status].includes(change.to)) {
      throw new AdminError(`An order that is "${ORDER_STATUS_LABELS[order.status]}" can't be moved to "${ORDER_STATUS_LABELS[change.to]}".`);
    }

    // Compare-and-set: only one of two simultaneous changes wins.
    const updated = await tx.order.updateMany({
      where: { id: orderId, status: expectedFrom },
      data: {
        status: change.to,
        ...(change.to === "CANCELLED" ? { cancelledAt: new Date() } : {}),
        ...(change.courier !== undefined ? { courier: change.courier || null } : {}),
        ...(change.trackingNumber !== undefined ? { trackingNumber: change.trackingNumber || null } : {}),
        ...(change.trackingUrl !== undefined ? { trackingUrl: change.trackingUrl || null } : {}),
      },
    });
    if (updated.count !== 1) throw new AdminError("Someone else just changed this order. Reload to see the latest.");

    if (change.to === "CANCELLED") await releaseReservation(tx, orderId, actorId, `Order ${order.orderNumber} cancelled`);
    const history = await tx.orderStatusHistory.create({
      data: { orderId, fromStatus: order.status, toStatus: change.to, note: change.note || null, changedById: actorId },
      select: { id: true },
    });
    await audit(tx, actorId, "order.status", "Order", orderId, { from: order.status, to: change.to });
    return { historyId: history.id, orderNumber: order.orderNumber, email: order.email, firstName: order.firstName, from: order.status };
  });
}

export async function updateOrderNote(actorId: string, orderId: string, internalNote: string | null) {
  return db.$transaction(async (tx) => {
    await tx.order.update({ where: { id: orderId }, data: { internalNote } });
    await audit(tx, actorId, "order.note", "Order", orderId);
  });
}

export async function markCustomerNotified(historyId: string) {
  await db.orderStatusHistory.update({ where: { id: historyId }, data: { customerNotified: true } });
}
