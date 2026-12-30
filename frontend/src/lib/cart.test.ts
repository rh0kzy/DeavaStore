import { describe, it, expect } from "vitest";
import { cartTotals } from "@/context/CartContext";
import { cartLineKey } from "@/lib/cart";
import type { CartItem, Product } from "@/lib/types";

function item(price: number, qty: number): CartItem {
  const product = { id: "p", name: "Test", slug: "test", category: "Bags", price, description: "", specs: [], imageUrls: [], stock: 10, active: true } as Product;
  return { product, qty };
}

describe("cartTotals", () => {
  it("adds the given wilaya delivery fee", () => {
    expect(cartTotals([item(1000, 1)], 400)).toEqual({ subtotal: 1000, delivery: 400, total: 1400 });
  });
  it("uses the stopdesk fee when provided", () => {
    expect(cartTotals([item(1000, 1)], 250)).toEqual({ subtotal: 1000, delivery: 250, total: 1250 });
  });
  it("charges no delivery on an empty cart", () => {
    expect(cartTotals([], 400)).toEqual({ subtotal: 0, delivery: 0, total: 0 });
  });
  it("multiplies price by quantity", () => {
    expect(cartTotals([item(1500, 3)], 700).subtotal).toBe(4500);
    expect(cartTotals([item(1500, 3)], 700).total).toBe(5200);
  });
});

describe("cartLineKey", () => {
  it("separates options of the same product and tolerates a missing option", () => {
    const base = item(1000, 1);
    expect(cartLineKey({ product: { id: "p" } as Product })).toBe("p::");
    expect(cartLineKey({ product: { id: "p" } as Product, option: "Black" })).toBe("p::Black");
    expect(cartLineKey({ ...base, option: "Silver" })).not.toBe(cartLineKey(base));
  });
});
