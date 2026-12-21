import { describe, expect, it } from "vitest";
import { CATEGORIES } from "./categories";
import { categoryLabel } from "./i18n";

describe("categories", () => {
  it("offers Bracelets in the catalogue filters and admin selector", () => {
    expect(CATEGORIES).toContain("Bracelets");
  });

  it("has an English and French label for Bracelets", () => {
    expect(categoryLabel("en", "Bracelets")).toBe("Bracelets");
    expect(categoryLabel("fr", "Bracelets")).toBe("Bracelets");
  });
});
