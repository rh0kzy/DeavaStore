// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Product } from "@/lib/types";

const mocks = vi.hoisted(() => ({ add: vi.fn(), push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: mocks.push }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({
  default: ({ fill: _fill, ...props }: Record<string, unknown>) => <img {...props} />,
}));
vi.mock("@/context/CartContext", () => ({
  useCart: () => ({ add: mocks.add, items: [], setQty: vi.fn(), remove: vi.fn(), clear: vi.fn(), subtotal: 0, count: 0, toast: "" }),
}));
import { translate, type TranslationKey } from "@/lib/i18n";

vi.mock("@/context/LanguageContext", () => ({
  useLanguage: () => ({
    lang: "en",
    setLang: vi.fn(),
    t: (key: string, vars?: Record<string, string | number>) =>
      translate("en", key as TranslationKey, vars),
    tp: <T,>(p: T) => p,
    tc: <T,>(c: T) => c,
  }),
}));

import ProductCard from "./ProductCard";

const product: Product = {
  id: "p1", name: "Silver Choker", slug: "silver-choker", category: "Necklaces", price: 1500,
  description: "A piece", specs: ["Silver"], imageUrls: [], stock: 5, active: true,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("ProductCard", () => {
  it("makes the whole product picture a link to the product page", () => {
    render(<ProductCard product={product} />);
    const link = screen.getByRole("link", { name: "View Silver Choker details" });
    expect(link.getAttribute("href")).toBe("/product/silver-choker");
    const img = screen.getByAltText("Silver Choker");
    expect(link.contains(img)).toBe(true);
  });

  it("keeps the add-to-cart button outside the picture link", () => {
    render(<ProductCard product={product} />);
    const addButton = screen.getByRole("button", { name: "Add Silver Choker to cart" });
    expect(addButton.closest("a")).toBeNull();
    fireEvent.click(addButton);
    expect(mocks.add).toHaveBeenCalledWith(product);
  });

  it("never shows a low-stock or remaining-count message", () => {
    render(<ProductCard product={{ ...product, stock: 3 }} />);
    expect(screen.queryByText(/low stock/i)).toBeNull();
    expect(screen.queryByText(/left/i)).toBeNull();
    expect(screen.queryByText(/out of stock/i)).toBeNull();
  });

  it("shows Out of stock and disables the add button when sold out", () => {
    render(<ProductCard product={{ ...product, stock: 0 }} />);
    expect(screen.getByText("Out of stock")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Add Silver Choker to cart" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows option thumbnails and sends option products to the product page to choose", () => {
    render(<ProductCard product={{ ...product, options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }, { name: "Silver", imageUrl: "https://example.test/silver.jpg" }] }} />);
    expect(screen.getByTitle("Black")).toBeTruthy();
    expect(screen.getByTitle("Silver")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Choose an option for Silver Choker" }));
    expect(mocks.push).toHaveBeenCalledWith("/product/silver-choker");
    expect(mocks.add).not.toHaveBeenCalled();
  });
});
