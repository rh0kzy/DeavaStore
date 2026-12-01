// @vitest-environment jsdom
import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, cartTotals, useCart } from "@/context/CartContext";
import type { Product } from "@/lib/types";

function product(id: string, overrides: Partial<Product> = {}): Product {
  return {
    id, name: `Product ${id}`, slug: id, category: "Bags", price: 1000,
    description: "", specs: [], imageUrls: [], stock: 5, active: true, ...overrides,
  };
}

function Probe({ onApi }: { onApi: (api: ReturnType<typeof useCart>) => void }) {
  onApi(useCart());
  return <span data-testid="count">{useCart().count}</span>;
}

let api: ReturnType<typeof useCart>;
function renderCart() {
  return render(<CartProvider><Probe onApi={value => { api = value; }} /></CartProvider>);
}

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("cartTotals", () => {
  it("adds delivery only when the cart is non-empty", () => {
    expect(cartTotals([], 400)).toEqual({ subtotal: 0, delivery: 0, total: 0 });
    expect(cartTotals([{ product: product("p"), qty: 2 }], 400)).toEqual({ subtotal: 2000, delivery: 400, total: 2400 });
  });
});

describe("CartProvider", () => {
  it("adds a product, increases quantity on a second add and caps at stock", () => {
    renderCart();
    const p = product("p1", { stock: 2 });
    act(() => api.add(p));
    act(() => api.add(p, 3));
    expect(api.items).toHaveLength(1);
    expect(api.items[0].qty).toBe(2);
    expect(api.count).toBe(2);
  });

  it("setQty clamps to stock and removes items at zero", () => {
    renderCart();
    act(() => api.add(product("p1")));
    act(() => api.setQty("p1", 99));
    expect(api.items[0].qty).toBe(5);
    act(() => api.setQty("p1", 0));
    expect(api.items).toEqual([]);
  });

  it("remove and clear update the cart", () => {
    renderCart();
    act(() => api.add(product("p1")));
    act(() => api.add(product("p2")));
    act(() => api.remove("p1"));
    expect(api.items.map(i => i.product.id)).toEqual(["p2"]);
    act(() => api.clear());
    expect(api.items).toEqual([]);
  });

  it("persists to localStorage after hydration and restores on mount", () => {
    localStorage.setItem("deava-cart", JSON.stringify([{ product: product("stored"), qty: 2 }]));
    const first = renderCart();
    expect(api.items[0].product.id).toBe("stored");
    first.unmount();
    renderCart();
    expect(api.items).toMatchObject([{ product: { id: "stored" }, qty: 2 }]);
  });

  it("ignores corrupt or invalid stored carts", () => {
    localStorage.setItem("deava-cart", "{not json");
    renderCart();
    expect(api.items).toEqual([]);
  });

  it("shows a toast when adding and clears it after 2.5s", () => {
    renderCart();
    act(() => api.add(product("p1")));
    expect(api.toast).toMatch(/Added/);
    act(() => { vi.advanceTimersByTime(2500); });
    expect(api.toast).toBe("");
  });
});
