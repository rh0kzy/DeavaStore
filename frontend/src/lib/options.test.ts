import { describe, expect, it } from "vitest";
import { MAX_PRODUCT_OPTIONS, readOptions } from "@/lib/options";

describe("readOptions", () => {
  it("keeps options that have a non-empty name and photo", () => {
    expect(readOptions([
      { name: "Black", imageUrl: "https://example.test/black.jpg" },
      { name: "Large", imageUrl: " https://example.test/large.jpg " },
      { name: "No photo" },
      { name: " ", imageUrl: "https://example.test/x.jpg" },
      { name: "Alt field", image: "https://example.test/alt.jpg" },
      "bogus",
      null,
    ])).toEqual([
      { name: "Black", imageUrl: "https://example.test/black.jpg" },
      { name: "Large", imageUrl: "https://example.test/large.jpg" },
      { name: "Alt field", imageUrl: "https://example.test/alt.jpg" },
    ]);
  });

  it("returns undefined for missing or empty data", () => {
    expect(readOptions(undefined)).toBeUndefined();
    expect(readOptions([])).toBeUndefined();
    expect(readOptions("nope")).toBeUndefined();
  });

  it("caps product options at five", () => {
    expect(MAX_PRODUCT_OPTIONS).toBe(5);
  });
});
