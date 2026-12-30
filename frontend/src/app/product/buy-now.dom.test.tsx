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
    expect(screen.getByText("Out of stock")).toBeTruthy();
    expect((screen.getByText("Add to cart") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByText("Buy now") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByText("Buy now"));
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("shows no low-stock count when only a few units remain", async () => {
    current = make(3);
    const { container } = renderPage();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Silver Choker" })).toBeTruthy());
    expect(container.textContent).not.toMatch(/low stock|left|in stock/i);
  });

  it("requires an option choice for option products and passes it to the cart", async () => {
    current = { ...make(5), options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }, { name: "Silver", imageUrl: "https://example.test/silver.jpg" }] };
    renderPage();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Silver Choker" })).toBeTruthy());
    expect(screen.getByText("Choose an option")).toBeTruthy();
    expect((screen.getByText("Add to cart") as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByText("Buy now") as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Silver" }));
    expect(screen.getByRole("button", { name: "Silver" }).getAttribute("aria-pressed")).toBe("true");
    expect((screen.getByText("Add to cart") as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(screen.getByText("Add to cart"));
    expect(mocks.add).toHaveBeenCalledWith(current, 1, "Silver");
    fireEvent.click(screen.getByText("Buy now"));
    expect(mocks.add).toHaveBeenCalledTimes(2);
    expect(mocks.push).toHaveBeenCalledWith("/checkout");
  });
});
