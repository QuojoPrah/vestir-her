import { randomInt } from "node:crypto";

// No 0/O/1/I/L so numbers read clearly over the phone and on WhatsApp.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

function code(length: number) {
  let out = "";
  for (let i = 0; i < length; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}

/** Customer-facing order number, e.g. VH-26-4F7K2Q. */
export function orderNumber(date = new Date()) {
  return `VH-${String(date.getUTCFullYear()).slice(2)}-${code(6)}`;
}

/** WhatsApp request number, e.g. WA-26-7QK3M2. */
export function whatsappRequestNumber(date = new Date()) {
  return `WA-${String(date.getUTCFullYear()).slice(2)}-${code(6)}`;
}
