import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("hero emblem markup", () => {
  it("uses the isolated necklace image and decorative sparkle layers", () => {
    const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");
    expect(source).toContain('/images/hero-necklace.png');
    expect(source).toContain('alt="Ornate silver bat pendant necklace"');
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

  it("has a transparent background and no retained shadow under the locket", () => {
    const script = `
from PIL import Image
import numpy as np
im = Image.open('/home/aymen/Projects/DeavaStore/frontend/public/images/hero-necklace.png').convert('RGBA')
a = np.array(im)
assert a.shape[2] == 4, 'PNG must have alpha'
h = a.shape[0]
tail = a[int(h * 0.97):, :, 3]
opaque = int(tail.max())
print(opaque)
`;
    const opaque = Number(execFileSync("python3", ["-c", script]).toString().trim());
    expect(opaque).toBeLessThan(200);
  });

  it("keeps the tall emblem contained by height inside the circular glow", () => {
    const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
    expect(css).toContain("height:min(460px,78vw)");
    expect(css).toContain(".brand{position:relative;z-index:1;display:grid;place-items:center;width:100%;height:100%");
  });

  it("leaves the header logo untouched", () => {
    const header = readFileSync(new URL("../components/Header.tsx", import.meta.url), "utf8");
    expect(header).toContain('/images/deava-logo.png');
  });

  it("caps the emblem with viewport-based dimensions so it cannot overflow into hero copy", () => {
    const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
    expect(css).toContain("max-height:min(360px,70vw)");
    expect(css).toContain("height:min(300px,78vw)");
    expect(css).toContain("max-height:min(300px,70vw)");
  });
});
