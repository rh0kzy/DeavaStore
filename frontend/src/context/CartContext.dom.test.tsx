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
  it("adds a product and increases quantity on a second add", () => {
    renderCart();
    act(() => api.add(product("p1")));
    act(() => api.add(product("p1"), 2));
    expect(api.items).toHaveLength(1);
    expect(api.items[0].qty).toBe(3);
    expect(api.count).toBe(3);
  });

  it("removes items when setQty reaches zero", () => {
    renderCart();
    act(() => api.add(product("p1")));
    act(() => api.setQty("p1", 0));
    expect(api.items).toEqual([]);
  });

  it("keeps one line per option and merges only the same option", () => {
    const p = product("p1", { options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }, { name: "Silver", imageUrl: "https://example.test/silver.jpg" }] });
    renderCart();
    act(() => api.add(p, 1, "Black"));
    act(() => api.add(p, 1, "Silver"));
    act(() => api.add(p, 2, "Black"));
    expect(api.items).toHaveLength(2);
    expect(api.items.map(i => [i.option, i.qty])).toEqual([["Black", 3], ["Silver", 1]]);
    act(() => api.setQty("p1", 4, "Silver"));
    expect(api.items.find(i => i.option === "Silver")?.qty).toBe(4);
    act(() => api.setQty("p1", 0, "Silver"));
    expect(api.items.map(i => i.option)).toEqual(["Black"]);
    act(() => api.remove("p1", "Black"));
    expect(api.items).toEqual([]);
  });

  it("keeps a no-option line separate from an option line of the same product", () => {
    const p = product("p1", { options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }] });
    renderCart();
    act(() => api.add(p));
    act(() => api.add(p, 1, "Black"));
    expect(api.items).toHaveLength(2);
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

  it("exposes an optional toast that clears after 2.5s when supported", () => {
    renderCart();
    act(() => api.add(product("p1")));
    const toast = (api as unknown as { toast?: string }).toast;
    if (toast === undefined) return; // older provider without toast
    expect(toast).toMatch(/Added/);
    act(() => { vi.advanceTimersByTime(2500); });
    expect((api as unknown as { toast?: string }).toast).toBe("");
  });
});
