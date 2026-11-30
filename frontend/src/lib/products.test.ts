import { describe, it, expect } from "vitest";
import { slugify, productDocument } from "@/lib/products";
import type { Product } from "@/lib/types";

const base: Omit<Product, "id"> = {
  name: "Collier grenat", slug: "collier-grenat", category: "Necklaces", price: 4500,
  description: "", specs: [], imageUrls: [], stock: 3, active: true,
};

describe("slugify", () => {
  it("lowercases, folds accents and replaces spaces", () => {
    expect(slugify("Sétif Pendentif  N°1")).toBe("setif-pendentif-n-1");
  });
  it("trims separators", () => {
    expect(slugify("  Bags & Belts  ")).toBe("bags-belts");
  });
});

describe("productDocument", () => {
  it("omits optional fields when absent", () => {
    const doc = productDocument(base, 1000);
    expect(doc).not.toHaveProperty("oldPrice");
    expect(doc).not.toHaveProperty("tag");
    expect(doc).toMatchObject({ slug: "collier-grenat", price: 4500, stock: 3, createdAt: 1000, updatedAt: 1000 });
  });
  it("keeps optional fields when provided", () => {
    const doc = productDocument({ ...base, oldPrice: 6000, tag: "New" }, 2000);
    expect(doc).toMatchObject({ oldPrice: 6000, tag: "New" });
  });
});
