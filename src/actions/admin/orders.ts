"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { OrderStatus, WhatsAppRequestStatus } from "@/generated/prisma/enums";
import { adminAction, formObject, type FormState } from "@/lib/admin/action";
import { changeOrderStatus, markCustomerNotified, updateOrderNote } from "@/lib/admin/orders";
import { changeWhatsAppStatus, updateWhatsAppDetails } from "@/lib/admin/whatsapp";
import { TAGS } from "@/lib/catalog/queries";
import { brandedEmail, sendEmail } from "@/lib/email/send";
import { checkbox, normaliseGhanaPhone } from "@/lib/validation/common";

const statusForm = z.object({
  from: z.enum(OrderStatus),
  to: z.enum(OrderStatus),
  note: z.string().trim().max(500).optional(),
  notify: checkbox,
  courier: z.string().trim().max(80).optional(),
  trackingNumber: z.string().trim().max(80).optional(),
  trackingUrl: z.union([z.literal(""), z.string().trim().url("Enter a full link starting with https://").max(300)]).optional(),
});

const CUSTOMER_MESSAGES: Partial<Record<OrderStatus, (n: string) => { heading: string; body: string }>> = {
  PROCESSING: (n) => ({ heading: "We're preparing your order", body: `Your order ${n} is being carefully prepared.` }),
  READY_FOR_DISPATCH: (n) => ({ heading: "Your order is ready", body: `Your order ${n} is packed and ready for dispatch or pickup.` }),
  SHIPPED: (n) => ({ heading: "Your order is on its way", body: `Your order ${n} is out for delivery.` }),
  DELIVERED: (n) => ({ heading: "Your order has been delivered", body: `Your order ${n} has been delivered. We hope you love it.` }),
  CANCELLED: (n) => ({ heading: "Your order was cancelled", body: `Your order ${n} has been cancelled. If you have questions, reply to this email or message us on WhatsApp.` }),
};

export async function changeOrderStatusAction(orderId: string, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("orders:update", async (actorId) => {
    const data = statusForm.parse(formObject(form));
    const r = await changeOrderStatus(actorId, orderId, data.from, {
      to: data.to,
      note: data.note,
      courier: data.courier,
      trackingNumber: data.trackingNumber,
      trackingUrl: data.trackingUrl,
    });
    if (data.to === "CANCELLED") updateTag(TAGS.catalog); // stock was released

    const template = CUSTOMER_MESSAGES[data.to];
    if (data.notify && template) {
      const { heading, body } = template(r.orderNumber);
      const tracking = data.trackingNumber ? ` Tracking: ${data.courier ? `${data.courier} ` : ""}${data.trackingNumber}.` : "";
      try {
        await sendEmail({ to: r.email, subject: `${heading} · ${r.orderNumber}`, ...brandedEmail({ heading, body: `Hello ${r.firstName}, ${body}${tracking}`, cta: data.trackingUrl ? { label: "Track delivery", url: data.trackingUrl } : undefined }) });
        await markCustomerNotified(r.historyId);
      } catch (error) {
        console.error("[orders] status email failed", error);
        return { ok: true, message: "Status updated, but the email to the customer could not be sent." };
      }
      return { ok: true, message: "Status updated and the customer was emailed." };
    }
    return { ok: true, message: "Status updated." };
  });
}

export async function saveOrderNoteAction(orderId: string, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("orders:update", async (actorId) => {
    const note = z.string().trim().max(2000).parse(String(form.get("internalNote") ?? ""));
    await updateOrderNote(actorId, orderId, note || null);
    return { ok: true, message: "Note saved." };
  });
}

export async function changeWhatsAppStatusAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("whatsapp:manage", async (actorId) => {
    const data = z.object({ from: z.enum(WhatsAppRequestStatus), to: z.enum(WhatsAppRequestStatus) }).parse(formObject(form));
    await changeWhatsAppStatus(actorId, id, data.from, data.to);
    return { ok: true, message: "Request updated." };
  });
}

export async function saveWhatsAppDetailsAction(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  return adminAction("whatsapp:manage", async (actorId) => {
    const data = z
      .object({ customerName: z.string().trim().max(80), phone: z.string().trim().max(30), adminNote: z.string().trim().max(2000) })
      .parse(formObject(form));
    let phone: string | null = null;
    if (data.phone) {
      phone = normaliseGhanaPhone(data.phone);
      if (!phone) return { message: "Enter a valid Ghana phone number, e.g. 024 123 4567.", errors: { phone: "Enter a valid Ghana phone number." } };
    }
    await updateWhatsAppDetails(actorId, id, { customerName: data.customerName || null, phone, adminNote: data.adminNote || null });
    return { ok: true, message: "Saved." };
  });
}
