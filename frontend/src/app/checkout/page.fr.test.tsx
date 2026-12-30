// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoEnglish, renderFr } from "@/test/frRender";
import type { CartItem, Product } from "@/lib/types";

const mocks = vi.hoisted(() => ({ placeOrder: vi.fn() }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("@/lib/orders", () => ({ placeOrder: mocks.placeOrder }));
vi.mock("@/lib/orderNotify", () => ({ notifyNewOrder: vi.fn() }));
vi.mock("@/context/CartContext", () => {
  const items: CartItem[] = [{
    product: {
      id: "p1", name: "Collier", slug: "p1", category: "Necklaces", price: 1500,
      description: "", specs: [], imageUrls: [], stock: 5, active: true,
    } as Product,
    qty: 1,
  }];
  return {
    cartTotals: (cart: CartItem[], fee = 0) => {
      const subtotal = cart.reduce((s, i) => s + i.product.price * i.qty, 0);
      return { subtotal, delivery: cart.length ? fee : 0, total: subtotal + (cart.length ? fee : 0) };
    },
    useCart: () => ({
      items, subtotal: 1500, clear: vi.fn(), setQty: vi.fn(), remove: vi.fn(), add: vi.fn(), count: 1, toast: "",
    }),
  };
});

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: null, profile: null, isAdmin: false, loading: false, login: vi.fn(), logout: vi.fn(), signup: vi.fn() }),
}));

import Checkout from "./page";

beforeEach(() => {
  localStorage.clear();
  mocks.placeOrder.mockReset();
});

describe("checkout page in French", () => {
  it("renders with no known English checkout strings", () => {
    const { container } = renderFr(<Checkout />);
    expectNoEnglish(container, ["No account needed", "Cash on delivery"]);
  });

  it("uses French labels from the dictionary", () => {
    const { container } = renderFr(<Checkout />);
    const text = container.textContent ?? "";
    expect(text).toContain("Commande");
    expect(text).toContain("Nom complet");
  });
});
