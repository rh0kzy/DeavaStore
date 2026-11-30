import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("mobile navigation", () => {
  it("labels the login link simply Login", () => {
    const source = readFileSync(new URL("./Header.tsx", import.meta.url), "utf8");
    expect(source).toContain('href="/login" onClick={() => setOpen(false)}>Login</Link>');
    expect(source).not.toContain("Admin log in");
  });
});
