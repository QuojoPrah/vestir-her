import "server-only";
import type { Role } from "@/generated/prisma/client";
import { db } from "@/lib/database/client";
import { AdminError, audit } from "./core";

export type SettingsData = {
  businessName: string;
  tagline: string;
  email: string | null;
  phone: string | null;
  whatsappNumber: string | null;
  whatsappGreeting: string;
  address: string | null;
  city: string;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  facebookUrl: string | null;
  announcements: string[];
  paymentChannels: string[];
  reservationMinutes: number;
  lowStockThreshold: number;
};

export async function saveSettings(actorId: string, data: SettingsData) {
  return db.$transaction(async (tx) => {
    await tx.storeSettings.upsert({ where: { id: "store" }, create: { id: "store", ...data }, update: data });
    await audit(tx, actorId, "settings.update", "StoreSettings", "store", { ...data });
  });
}

export type HeroData = {
  eyebrow: string | null;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  imagePublicId: string | null;
  imageAlt: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  secondaryLabel: string | null;
  secondaryHref: string | null;
};

export async function saveHeroBanner(actorId: string, data: HeroData) {
  return db.$transaction(async (tx) => {
    const current = await tx.banner.findFirst({ where: { placement: "HERO" }, orderBy: { sortOrder: "asc" }, select: { id: true } });
    const b = current
      ? await tx.banner.update({ where: { id: current.id }, data: { ...data, isActive: true } })
      : await tx.banner.create({ data: { ...data, placement: "HERO", isActive: true } });
    await audit(tx, actorId, "banner.update", "Banner", b.id, { title: data.title });
  });
}

// ── Team ──────────────────────────────────────────────────────────────────
/**
 * Owner-only. Changing someone's role signs them out everywhere, so the new
 * permissions apply at once. The last owner can't be demoted, and owners
 * can't change their own role (so nobody locks themselves out by accident).
 */
export async function setUserRole(actorId: string, email: string, role: Role) {
  return db.$transaction(async (tx) => {
    const user = await tx.user.findUnique({ where: { email: email.trim().toLowerCase() }, select: { id: true, role: true, name: true } });
    if (!user) throw new AdminError("No account uses this email. Ask them to create an account first.", "email");
    if (user.id === actorId) throw new AdminError("You can't change your own role.", "email");
    if (user.role === role) return { name: user.name, changed: false };
    if (user.role === "OWNER") {
      const owners = await tx.user.count({ where: { role: "OWNER" } });
      if (owners <= 1) throw new AdminError("The store needs at least one owner.");
    }
    await tx.user.update({ where: { id: user.id }, data: { role } });
    await tx.session.deleteMany({ where: { userId: user.id } });
    await audit(tx, actorId, "team.role", "User", user.id, { from: user.role, to: role });
    return { name: user.name, changed: true };
  });
}

// ── Customers ─────────────────────────────────────────────────────────────
export async function saveCustomerNote(actorId: string, userId: string, adminNote: string | null) {
  return db.$transaction(async (tx) => {
    await tx.customerProfile.upsert({ where: { userId }, create: { userId, adminNote }, update: { adminNote } });
    await audit(tx, actorId, "customer.note", "User", userId);
  });
}
