import { afterAll, describe, expect, it } from "vitest";
import { db } from "@/lib/database/client";
import { rateLimit } from "@/lib/rate-limit";

afterAll(() => db.$disconnect());

describe("rateLimit", () => {
  it("allows the limit and blocks the next request in the window", async () => {
    const key = `test:${Date.now()}`;
    const results = [];
    for (let i = 0; i < 4; i++) results.push((await rateLimit(key, 3, 60)).ok);
    expect(results).toEqual([true, true, true, false]);
  });

  it("is atomic under concurrent requests", async () => {
    const key = `test-concurrent:${Date.now()}`;
    const results = await Promise.all(Array.from({ length: 10 }, () => rateLimit(key, 5, 60)));
    expect(results.filter((r) => r.ok)).toHaveLength(5);
  });
});
