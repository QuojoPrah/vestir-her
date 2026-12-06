import "server-only";
import { Prisma } from "@/generated/prisma/client";

export type Tx = Prisma.TransactionClient;

/** A rule the admin broke (shown to them as-is), optionally tied to a form field. */
export class AdminError extends Error {
  constructor(
    message: string,
    public field?: string,
  ) {
    super(message);
    this.name = "AdminError";
  }
}

/** Records who changed what. Every admin mutation calls this inside its transaction. */
export function audit(tx: Tx, actorId: string, action: string, entity: string, entityId: string | null, data?: Prisma.InputJsonValue) {
  return tx.auditLog.create({ data: { actorId, action, entity, entityId, data } });
}

/** Turns a unique-constraint violation into a friendly field error. */
export function uniqueViolation(error: unknown, fields: Record<string, string>): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    const target = JSON.stringify(error.meta ?? {});
    for (const [field, message] of Object.entries(fields)) if (target.includes(field)) throw new AdminError(message, field);
    throw new AdminError(Object.values(fields)[0] ?? "That value is already in use.");
  }
  throw error;
}
