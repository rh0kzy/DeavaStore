import { describe, expect, it } from "vitest";
import {
  MAX_COLORS,
  formatColors,
  normalizeHex,
  parseColors,
  readColors,
} from "@/lib/colors";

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

describe("parseColors", () => {
  it("returns no colors for empty or blank input", () => {
    expect(parseColors("")).toEqual({ colors: [] });
    expect(parseColors("  \n \n")).toEqual({ colors: [] });
  });

  it("parses names with optional hex swatches", () => {
    expect(parseColors("Black #111111\nAntique Silver\n  Dark  Red   #ABC ")).toEqual({
      colors: [
        { name: "Black", hex: "#111111" },
        { name: "Antique Silver" },
        { name: "Dark  Red", hex: "#aabbcc" },
      ],
    });
  });

  it("rejects an invalid hex token", () => {
    expect(parseColors("Black #12").error).toBe("hexInvalid");
  });

  it("rejects a hex-only line with no name", () => {
    expect(parseColors("#111111").error).toBe("nameRequired");
  });

  it("rejects a name longer than 40 characters", () => {
    expect(parseColors("x".repeat(41)).error).toBe("nameTooLong");
    expect(parseColors("x".repeat(40)).colors[0].name).toHaveLength(40);
  });

  it("rejects duplicates regardless of case", () => {
    expect(parseColors("Black\nblack").error).toBe("duplicate");
  });

  it("caps the number of colors", () => {
    const lines = Array.from({ length: MAX_COLORS + 1 }, (_, i) => `Color ${i}`).join("\n");
    expect(parseColors(lines).error).toBe("tooMany");
  });
});

describe("formatColors", () => {
  it("round-trips parsed colors", () => {
    const text = "Black #111111\nIvory";
    expect(formatColors(parseColors(text).colors)).toBe(text);
    expect(formatColors(undefined)).toBe("");
    expect(formatColors([])).toBe("");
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
