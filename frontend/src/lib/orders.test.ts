import { describe, it, expect } from "vitest";
import { validateCartStock } from "@/lib/orders";
import type { CartItem, Product } from "@/lib/types";

function item(productId: string, qty: number, name = "Test product"): CartItem {
  const product = {
    id: productId, name, slug: productId, category: "Bags", price: 1000,
    description: "", specs: [], imageUrls: [], stock: 10, active: true,
  } as Product;
  return { product, qty };
}

describe("validateCartStock", () => {
  it("returns no errors for an empty cart", () => {
    expect(validateCartStock([], {})).toEqual([]);
  });

  it("returns no errors when stock is sufficient", () => {
    expect(validateCartStock([item("p1", 2)], { p1: 5 })).toEqual([]);
  });

  it("returns one error when stock is insufficient", () => {
    const errors = validateCartStock([item("p1", 5)], { p1: 2 });
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Test product");
  });

  it("returns exactly one error when only the second of two items is short", () => {
    const errors = validateCartStock(
      [item("p1", 1), item("p2", 4, "Second product")],
      { p1: 3, p2: 2 },
    );
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Second product");
  });

  it("returns one error when a product has no stock entry", () => {
    const errors = validateCartStock([item("missing", 1)], {});
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Test product");
  });

  it("returns one error when stock is negative", () => {
    expect(validateCartStock([item("p1", 1)], { p1: -1 })).toHaveLength(1);
  });

  it("aggregates duplicate product ids before checking stock", () => {
    expect(validateCartStock([item("p1", 3), item("p1", 2)], { p1: 5 })).toEqual([]);
    expect(validateCartStock([item("p1", 3), item("p1", 2)], { p1: 4 })).toEqual([
      "Not enough stock for Test product",
    ]);
  });

  it("rejects non-positive and non-integer quantities", () => {
    expect(validateCartStock([item("p1", 0)], { p1: 5 })).toHaveLength(1);
    expect(validateCartStock([item("p1", -2)], { p1: 5 })).toHaveLength(1);
    expect(validateCartStock([item("p1", 1.5)], { p1: 5 })).toHaveLength(1);
  });

  it("rejects non-numeric stock values", () => {
    expect(validateCartStock([item("p1", 1)], { p1: NaN })).toHaveLength(1);
    expect(validateCartStock([item("p1", 1)], { p1: "5" as unknown as number })).toHaveLength(1);
  });
});
