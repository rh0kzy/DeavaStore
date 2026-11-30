import { describe, it, expect } from "vitest";
import { cartTotals } from "@/context/CartContext";
import type { CartItem, Product } from "@/lib/types";

function item(price: number, qty: number): CartItem {
  const product = { id: "p", name: "Test", slug: "test", category: "Bags", price, description: "", specs: [], imageUrls: [], stock: 10, active: true } as Product;
  return { product, qty };
}

describe("cartTotals", () => {
  it("adds 600 DA delivery below the free threshold", () => {
    expect(cartTotals([item(1000, 1)])).toEqual({ subtotal: 1000, delivery: 600, total: 1600 });
  });
  it("makes delivery free at exactly 8,000 DA", () => {
    expect(cartTotals([item(8000, 1)]).delivery).toBe(0);
  });
  it("uses zero totals for an empty cart", () => {
    expect(cartTotals([])).toEqual({ subtotal: 0, delivery: 0, total: 0 });
  });
  it("multiplies price by quantity", () => {
    expect(cartTotals([item(1500, 3)]).subtotal).toBe(4500);
  });
});
