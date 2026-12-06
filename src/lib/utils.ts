import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ghs = new Intl.NumberFormat("en-GH", {
  style: "currency",
  currency: "GHS",
  currencyDisplay: "symbol",
  minimumFractionDigits: 2,
});

/**
 * Formats an amount held in pesewas (the minor unit, 100 pesewas = GH₵1).
 * All money in the app is stored and calculated as integer pesewas.
 */
export function formatGHS(pesewas: number): string {
  if (!Number.isFinite(pesewas)) throw new TypeError("Amount must be a finite number");
  // Intl renders "GHS" for some runtimes; normalise to the cedi sign customers expect.
  return ghs.format(pesewas / 100).replace(/^GHS\s?/, "GH₵");
}

/**
 * Builds a wa.me click-to-chat URL. The number must be in international
 * format; spaces, dashes, brackets and a leading "+" are stripped. A local
 * Ghanaian number starting with 0 is converted to 233.
 */
export function whatsappUrl(number: string, message: string): string {
  let digits = number.replace(/[^\d]/g, "");
  if (digits.startsWith("0") && digits.length === 10) digits = `233${digits.slice(1)}`;
  const text = encodeURIComponent(message);
  return digits ? `https://wa.me/${digits}?text=${text}` : `https://wa.me/?text=${text}`;
}

/** "amara@example.com" → "a••••@example.com" (for roles without full customer access). */
export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "•••";
  return `${local.slice(0, 1)}${"•".repeat(Math.max(2, Math.min(6, local.length - 1)))}@${domain}`;
}
