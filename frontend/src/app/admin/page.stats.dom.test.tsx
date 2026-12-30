// @vitest-environment jsdom
import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Order, OrderStatus, Product } from "@/lib/types";
import { translate, type TranslationKey } from "@/lib/i18n";

const mocks = vi.hoisted(() => ({
  subscribeAllOrders: vi.fn(),
  subscribeAllProducts: vi.fn(),
  ordersCb: null as null | ((orders: Order[]) => void),
  productsCb: null as null | ((products: Product[]) => void),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("@/components/AdminShell", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  useAdminAccess: () => true,
}));
vi.mock("@/components/StatusPill", () => ({
  default: ({ status }: { status: string }) => <span>{status}</span>,
}));
vi.mock("@/lib/orders", () => ({ subscribeAllOrders: mocks.subscribeAllOrders }));
vi.mock("@/lib/products", () => ({
  subscribeAllProducts: mocks.subscribeAllProducts,
  formatPrice: (value: number) => `${value} DA`,
}));
vi.mock("@/context/LanguageContext", () => {
  const t = (key: string, vars?: Record<string, string | number>) =>
    translate("en", key as TranslationKey, vars);
  const language = { lang: "en", setLang: vi.fn(), t, ts: (s: string) => s, tp: <T,>(p: T) => p, tc: <T,>(c: T) => c };
  return { useLanguage: () => language };
});

import AdminHome from "./page";

function order(id: string, status: OrderStatus, total: number): Order {
  return {
    id, customerId: "guest", customer: { name: "Amina", phone: "0550123456" },
    items: [{ productId: "p1", name: "Collier", price: total, qty: 1 }],
    subtotal: total, delivery: 400, total: total + 400, status,
    wilaya: "Alger", address: "Rue 1", deliveryMethod: "domicile", createdAt: 1000, updatedAt: 1000,
  };
}

function product(id: string, stock: number): Product {
  return {
    id, name: id, slug: id, category: "Bags", price: 1000,
    description: "", specs: [], imageUrls: [], stock, active: true,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.ordersCb = null;
  mocks.productsCb = null;
  mocks.subscribeAllOrders.mockImplementation((cb: (orders: Order[]) => void) => {
    mocks.ordersCb = cb;
    return () => {};
  });
  mocks.subscribeAllProducts.mockImplementation((cb: (products: Product[]) => void) => {
    mocks.productsCb = cb;
    return () => {};
  });
});

describe("admin dashboard live stats", () => {
  it("recomputes orders, pending, revenue and products when an order is deleted and stock restored", async () => {
    const { container } = render(<AdminHome />);
    await waitFor(() => expect(mocks.ordersCb).not.toBeNull());
    expect(mocks.productsCb).not.toBeNull();

    act(() => {
      mocks.ordersCb!([
        order("o1", "pending", 1500),
        order("o2", "delivered", 2000),
        order("o3", "cancelled", 999),
      ]);
      mocks.productsCb!([product("p1", 3), product("p2", 0), product("p3", 10)]);
    });

    const cards = () => Array.from(container.querySelectorAll(".stat-card")).map(el => el.textContent);
    await waitFor(() => expect(cards().length).toBe(4));
    expect(cards()).toEqual([
      "Total orders3All time",
      "Pending orders1Awaiting a status update",
      "Total revenue4300 DAExcludes cancelled orders",
      "Products31 low stock · 1 out of stock",
    ]);

    // Delete the pending order (1900 total) and restore its product stock (3 -> 8).
    act(() => {
      mocks.ordersCb!([
        order("o2", "delivered", 2000),
        order("o3", "cancelled", 999),
      ]);
      mocks.productsCb!([product("p1", 8), product("p2", 0), product("p3", 10)]);
    });

    expect(cards()).toEqual([
      "Total orders2All time",
      "Pending orders0Awaiting a status update",
      "Total revenue2400 DAExcludes cancelled orders",
      "Products30 low stock · 1 out of stock",
    ]);
  });
});
