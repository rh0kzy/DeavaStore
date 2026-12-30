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

import ProductPage from "./[slug]/page";

const urls = [
  "https://example.test/one.jpg",
  "https://example.test/two.jpg",
  "https://example.test/three.jpg",
];

function make(overrides: Partial<Product> = {}): Product {
  return {
    id: "p1", name: "Silver Choker", slug: "silver-choker", category: "Necklaces", price: 1500,
    description: "A piece", specs: ["Silver"], imageUrls: urls, stock: 5, active: true, ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getProductBySlug.mockResolvedValue(make());
});

function renderPage() {
  return render(<ProductPage params={Promise.resolve({ slug: "silver-choker" })} />);
}

describe("product photo gallery", () => {
  it("shows thumbnails, starts on the first photo and switches the main photo", async () => {
    renderPage();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Silver Choker" })).toBeTruthy());
    const main = screen.getByAltText("Photo of Silver Choker") as HTMLImageElement;
    expect(main.getAttribute("src")).toBe(urls[0]);
    const group = screen.getByRole("group", { name: "Product photos" });
    expect(group.querySelectorAll("button")).toHaveLength(3);
    expect(screen.getByRole("button", { name: "View photo 1 of Silver Choker" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "View photo 3 of Silver Choker" }));
    expect((screen.getByAltText("Photo of Silver Choker") as HTMLImageElement).getAttribute("src")).toBe(urls[2]);
    expect(screen.getByRole("button", { name: "View photo 3 of Silver Choker" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "View photo 1 of Silver Choker" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("does not render thumbnails for a single-photo product", async () => {
    mocks.getProductBySlug.mockResolvedValue(make({ imageUrls: [urls[0]] }));
    renderPage();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Silver Choker" })).toBeTruthy());
    expect(screen.queryByRole("group", { name: "Product photos" })).toBeNull();
  });
});

describe("product options", () => {
  it("requires selecting an option and shows the selected option photo as the main photo", async () => {
    mocks.getProductBySlug.mockResolvedValue(make({
      options: [
        { name: "Black", imageUrl: "https://example.test/black.jpg" },
        { name: "Large", imageUrl: "https://example.test/large.jpg" },
      ],
    }));
    renderPage();
    await waitFor(() => expect(screen.getByRole("heading", { name: "Silver Choker" })).toBeTruthy());
    expect(screen.getByText("Options")).toBeTruthy();
    expect(screen.getByText("Choose an option")).toBeTruthy();
    expect((screen.getByText("Add to cart") as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Large" }));
    expect((screen.getByAltText("Photo of Silver Choker") as HTMLImageElement).getAttribute("src"))
      .toBe("https://example.test/large.jpg");
    expect((screen.getByText("Add to cart") as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(screen.getByText("Add to cart"));
    expect(mocks.add).toHaveBeenCalledWith(expect.objectContaining({ id: "p1" }), 1, "Large");
  });
});
