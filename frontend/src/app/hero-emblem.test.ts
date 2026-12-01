import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";

const here = (name: string) => fileURLToPath(new URL(name, import.meta.url));

/**
 * Decode a PNG's alpha channel with Node built-ins only (no python/numpy).
 * Supports the color types used by Next.js/public assets (RGBA and RGB),
 * non-interlaced. Returns one alpha byte per pixel, row-major.
 */
function pngAlpha(path: string): { width: number; height: number; alpha: Uint8Array } {
  const buf = readFileSync(path);
  expect(buf.subarray(1, 4).toString()).toBe("PNG");
  let pos = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idat: Buffer[] = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      expect(data[12]).toBe(0); // non-interlaced
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + len;
  }
  expect(bitDepth).toBe(8);
  const channels = colorType === 6 ? 4 : colorType === 2 ? 3 : 0;
  expect(channels).toBeGreaterThan(0);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = new Uint8Array(width * height);
  const prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? line[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += Math.floor((a + b) / 2);
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      line[x] = v & 0xff;
    }
    for (let x = 0; x < width; x++) out[y * width + x] = line[x * channels + channels - 1];
    line.copy(prev);
  }
  return { width, height, alpha: out };
}

describe("hero emblem markup", () => {
  it("uses the isolated necklace image and decorative sparkle layers", () => {
    const source = readFileSync(here("./page.tsx"), "utf8");
    expect(source).toContain("/images/hero-necklace.png");
    expect(source).toContain('alt="Ornate silver bat pendant necklace"');
    expect(source).toContain('className="sparkle sparkle-a"');
    expect(source).toContain('className="sparkle sparkle-b"');
  });

  it("defines GPU-friendly pendant motion and reduced-motion coverage", () => {
    const css = readFileSync(here("./globals.css"), "utf8");
    expect(css).toContain("@keyframes pendulum");
    expect(css).toContain("@keyframes twinkle");
    expect(css).toContain("@keyframes glow-pulse");
    expect(css).toContain("@media(prefers-reduced-motion:reduce)");
    expect(css).toContain("animation:pendulum 7s");
  });

  it("has a transparent background and no retained shadow under the locket", () => {
    const { width, height, alpha } = pngAlpha(
      fileURLToPath(new URL("../../public/images/hero-necklace.png", import.meta.url)),
    );
    expect(width).toBeGreaterThan(0);
    const tailStart = Math.floor(height * 0.97) * width;
    const maxAlpha = alpha.subarray(tailStart).reduce((max, value) => Math.max(max, value), 0);
    expect(maxAlpha).toBeLessThan(200);
  });

  it("keeps the tall emblem contained by height inside the circular glow", () => {
    const css = readFileSync(here("./globals.css"), "utf8");
    expect(css).toContain("height:min(460px,78vw)");
    expect(css).toContain(".brand{position:relative;z-index:1;display:grid;place-items:center;width:100%;height:100%");
  });

  it("leaves the header logo untouched", () => {
    const header = readFileSync(here("../components/Header.tsx"), "utf8");
    expect(header).toContain("/images/deava-logo.png");
  });

  it("caps the emblem with viewport-based dimensions so it cannot overflow into hero copy", () => {
    const css = readFileSync(here("./globals.css"), "utf8");
    expect(css).toContain("max-height:min(360px,70vw)");
    expect(css).toContain("height:min(300px,78vw)");
    expect(css).toContain("max-height:min(300px,70vw)");
  });
});
