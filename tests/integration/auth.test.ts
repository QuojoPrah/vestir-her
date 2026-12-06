import { afterAll, describe, expect, it } from "vitest";
import { auth } from "@/lib/auth/auth";
import { db } from "@/lib/database/client";

afterAll(() => db.$disconnect());

describe("authentication", () => {
  it("creates customers only — a role sent by the client is ignored", async () => {
    const res = await auth.api.signUpEmail({
      body: { name: "Ama Mensah", email: "ama@example.test", password: "correct-horse-1", phone: "024 123 4567", role: "OWNER" } as never,
    });
    const user = await db.user.findUniqueOrThrow({ where: { id: res.user.id } });
    expect(user.role).toBe("CUSTOMER");
    expect(user.phone).toBe("+233241234567");
  });

  it("rejects an invalid Ghana phone number", async () => {
    await expect(
      auth.api.signUpEmail({ body: { name: "Bad Phone", email: "bad@example.test", password: "correct-horse-1", phone: "12345" } as never }),
    ).rejects.toThrow(/phone/i);
  });

  it("rejects short passwords", async () => {
    await expect(auth.api.signUpEmail({ body: { name: "Short", email: "short@example.test", password: "short" } })).rejects.toThrow();
  });

  it("signs in with the right password and stores a hashed one", async () => {
    const res = await auth.api.signInEmail({ body: { email: "ama@example.test", password: "correct-horse-1" } });
    expect(res.user.email).toBe("ama@example.test");
    const account = await db.account.findFirstOrThrow({ where: { userId: res.user.id, providerId: "credential" } });
    expect(account.password).not.toContain("correct-horse-1");
    await expect(auth.api.signInEmail({ body: { email: "ama@example.test", password: "wrong-password-1" } })).rejects.toThrow();
  });
});
