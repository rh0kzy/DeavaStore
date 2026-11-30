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

  it("defines GPU-friendly pendant motion and reduced-motion coverage", () => {
    const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
    expect(css).toContain("@keyframes pendulum");
    expect(css).toContain("@keyframes twinkle");
    expect(css).toContain("@keyframes glow-pulse");
    expect(css).toContain("@media(prefers-reduced-motion:reduce)");
    expect(css).toContain("animation:pendulum 7s");
  });
});
