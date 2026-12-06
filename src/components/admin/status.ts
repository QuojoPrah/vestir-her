/** Badge colours for order, payment and WhatsApp statuses (shared by list and detail pages). */
export const ORDER_TONE = {
  PENDING_PAYMENT: "gold",
  PAID: "green",
  PROCESSING: "wine",
  READY_FOR_DISPATCH: "wine",
  SHIPPED: "wine",
  DELIVERED: "green",
  CANCELLED: "neutral",
  REFUNDED: "neutral",
} as const;

export const PAYMENT_TONE = { UNPAID: "neutral", PENDING: "gold", PAID: "green", FAILED: "red", PARTIALLY_REFUNDED: "gold", REFUNDED: "neutral" } as const;
export const PAYMENT_LABELS = { UNPAID: "Unpaid", PENDING: "Pending", PAID: "Paid", FAILED: "Failed", PARTIALLY_REFUNDED: "Partly refunded", REFUNDED: "Refunded" } as const;

export const WHATSAPP_TONE = { LINK_OPENED: "gold", IN_CONVERSATION: "wine", AVAILABILITY_CONFIRMED: "wine", CONVERTED: "green", CANCELLED: "neutral", EXPIRED: "neutral" } as const;
