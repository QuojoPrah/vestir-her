import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * A server component that imports a constant from a "use client" file gets a
 * client reference, not the value (this once left admin inputs unstyled).
 * Server files may import components from client files, but no constants.
 */
function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : /\.tsx?$/.test(f) ? [p] : [];
  });
}

const all = files("src").map((f) => ({ f, src: readFileSync(f, "utf8") }));
const isClient = (src: string) => /^["']use client["']/.test(src.trimStart());
const modulePath = (f: string) => "@/" + relative("src", f).replace(/\.tsx?$/, "");

describe("client module boundary", () => {
  it("server files import no constants from 'use client' files", () => {
    const offenders: string[] = [];
    for (const client of all.filter((x) => isClient(x.src))) {
      const constants = [...client.src.matchAll(/^export const (\w+)\s*(?::[^=]+)?=\s*(?!\(|async\b|function\b)/gm)].map((m) => m[1]).filter((n) => !/^[A-Z][a-z]/.test(n)); // PascalCase = component
      if (!constants.length) continue;
      const spec = modulePath(client.f);
      for (const server of all.filter((x) => !isClient(x.src))) {
        for (const m of server.src.matchAll(/import\s*\{([^}]*)\}\s*from\s*["']([^"']+)["']/g)) {
          const from = m[2].startsWith(".") ? modulePath(join(server.f, "..", m[2])) : m[2];
          if (from !== spec) continue;
          for (const name of m[1].split(",").map((n) => n.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0])) {
            if (constants.includes(name)) offenders.push(`${server.f} imports ${name} from ${spec}`);
          }
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
