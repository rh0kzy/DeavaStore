import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("hero emblem markup", () => {
  it("uses the isolated necklace image and decorative sparkle layers", () => {
    const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
    expect(source).toContain('/images/hero-necklace.png');
    expect(source).toContain('alt="Ornate Deava heart locket necklace"');
    expect(source).toContain('className="sparkle sparkle-a"');
    expect(source).toContain('className="sparkle sparkle-b"');
  });
});
