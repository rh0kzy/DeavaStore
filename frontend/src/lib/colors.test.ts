import { describe, expect, it } from "vitest";
import {
  COLOR_PALETTE,
  colorLabel,
  normalizeHex,
  paletteColor,
  paletteSelection,
  readColors,
} from "@/lib/colors";

describe("COLOR_PALETTE", () => {
  it("offers twelve distinct valid colors", () => {
    expect(COLOR_PALETTE).toHaveLength(12);
    expect(new Set(COLOR_PALETTE.map(c => c.name)).size).toBe(12);
    expect(new Set(COLOR_PALETTE.map(c => c.hex)).size).toBe(12);
    for (const color of COLOR_PALETTE) {
      expect(normalizeHex(color.hex)).toBe(color.hex);
      expect(color.nameFr.length).toBeGreaterThan(0);
    }
  });
});

describe("paletteColor", () => {
  it("matches English and French names case-insensitively", () => {
    expect(paletteColor("black")?.name).toBe("Black");
    expect(paletteColor("Noir")?.name).toBe("Black");
    expect(paletteColor(" BORDEAUX ")?.name).toBe("Burgundy");
  });

  it("returns undefined for unknown colors", () => {
    expect(paletteColor("Neon")).toBeUndefined();
  });
});

describe("colorLabel", () => {
  it("returns localized labels for palette colors", () => {
    expect(colorLabel("en", "Black")).toBe("Black");
    expect(colorLabel("fr", "Black")).toBe("Noir");
    expect(colorLabel("fr", "Noir")).toBe("Noir");
  });

  it("falls back to the stored name for unknown legacy colors", () => {
    expect(colorLabel("fr", "Custom shade")).toBe("Custom shade");
  });
});

describe("paletteSelection", () => {
  it("returns selected colors in palette order with hex values", () => {
    expect(paletteSelection(["Silver", "Noir", "Silver"])).toEqual([
      { name: "Black", hex: "#111111" },
      { name: "Silver", hex: "#c0c0c0" },
    ]);
    expect(paletteSelection([])).toEqual([]);
  });
});

describe("normalizeHex", () => {
  it("normalizes 3- and 6-digit hex values to lowercase #rrggbb", () => {
    expect(normalizeHex("#ABC")).toBe("#aabbcc");
    expect(normalizeHex("#A1B2C3")).toBe("#a1b2c3");
    expect(normalizeHex(" #fff ")).toBe("#ffffff");
  });

  it("rejects invalid hex values", () => {
    expect(normalizeHex("abc")).toBeNull();
    expect(normalizeHex("#12")).toBeNull();
    expect(normalizeHex("#gggggg")).toBeNull();
    expect(normalizeHex("#1234567")).toBeNull();
  });
});

describe("readColors", () => {
  it("filters stored junk and normalizes hex values", () => {
    expect(readColors([
      { name: "Black", hex: "#000" },
      { name: " " },
      "bogus",
      { name: "Silver", hex: "nope" },
      null,
    ])).toEqual([
      { name: "Black", hex: "#000000" },
      { name: "Silver" },
    ]);
  });

  it("returns undefined when nothing valid is stored", () => {
    expect(readColors(undefined)).toBeUndefined();
    expect(readColors("black")).toBeUndefined();
    expect(readColors([])).toBeUndefined();
  });
});
