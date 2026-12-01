// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@/lib/types";

const mocks = vi.hoisted(() => ({ add: vi.fn(), push: vi.fn(), getProductBySlug: vi.fn() }));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("@/context/CartContext", () => ({
  useCart: () => ({ add: mocks.add, items: [], setQty: vi.fn(), remove: vi.fn(), clear: vi.fn(), subtotal: 0, count: 0, toast: "" }),
}));
vi.mock("@/context/LanguageContext", () => ({
  useLanguage: () => ({ lang: "en", setLang: vi.fn(), t: (key: string) => ({
    "product.add": "Add to cart", "product.buyNow": "Buy now", "product.loading": "Loading…",
    "product.notFound": "Product not found", "product.notFoundText": "This piece is no longer available.",
    "product.back": "Back to the collection", "product.error": "Could not load this product.",
  }[key] ?? key) }),
}));
vi.mock("@/lib/products", () => ({
  getProductBySlug: mocks.getProductBySlug,
  formatPrice: (value: number) => `${value} DA`,
}));

let current: Product;
function make(stock: number): Product {
  return {
    id: "p1", name: "Silver Choker", slug: "silver-choker", category: "Necklaces", price: 1500,
    description: "A piece", specs: ["Silver"], imageUrls: [], stock, active: true,
  };
}

import ProductPage from "./[slug]/page";

beforeEach(() => {
  vi.clearAllMocks();
  current = make(5);
  mocks.getProductBySlug.mockImplementation(() => Promise.resolve(current));
});

function renderPage() {
  return render(<ProductPage params={Promise.resolve({ slug: "silver-choker" })} />);
}

describe("product page buy now", () => {
  it("offers a Buy now button next to Add to cart", async () => {
    renderPage();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Silver Choker" })).toBeTruthy());
    const add = screen.getByText("Add to cart");
    const buy = screen.getByText("Buy now");
    expect(add.tagName).toBe("BUTTON");
    expect(buy.tagName).toBe("BUTTON");
    fireEvent.click(buy);
    expect(mocks.add).toHaveBeenCalledWith(current);
    expect(mocks.push).toHaveBeenCalledWith("/checkout");
  });

  it("cannot buy an out-of-stock product", async () => {
    current = make(0);
    renderPage();
    await waitFor(() => expect(screen.getByText("Buy now")).toBeTruthy());
    expect((screen.getByText("Add to cart") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByText("Buy now") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByText("Buy now"));
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
