// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { expectNoEnglish, renderFr } from "@/test/frRender";
import type { Product } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  getAllProducts: vi.fn(),
  saveProduct: vi.fn(),
  deleteProduct: vi.fn(),
  isAdmin: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/admin/products" }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({ user: { uid: "admin-uid", email: "admin@deava.test" }, loading: false, logout: vi.fn() }),
}));
vi.mock("@/lib/admin", () => ({ isAdmin: mocks.isAdmin }));
vi.mock("@/lib/products", () => ({
  getAllProducts: mocks.getAllProducts,
  saveProduct: mocks.saveProduct,
  deleteProduct: mocks.deleteProduct,
  formatPrice: (value: number) => `${value} DA`,
  slugify: (value: string) => value.toLowerCase().replace(/\s+/g, "-"),
}));

import ProductsPage from "./page";

const product: Product = {
  id: "p1", name: "Collier", slug: "collier", category: "Necklaces", price: 1500,
  description: "", specs: [], imageUrls: [], stock: 5, active: true,
};

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mocks.isAdmin.mockResolvedValue(true);
  mocks.getAllProducts.mockResolvedValue([product]);
});

describe("admin products page in French", () => {
  it("renders with no known English admin strings", async () => {
    const { container } = renderFr(<ProductsPage />);
    await vi.waitFor(() => expect(container.textContent).toContain("Collier"));
    expectNoEnglish(container, ["Create new product", "Try again", "Edit", "Delete", "Overview"]);
  });

  it("shows French navigation from the dictionary", async () => {
    const { container } = renderFr(<ProductsPage />);
    await vi.waitFor(() => expect(container.textContent).toContain("Collier"));
    expect(container.textContent).toContain("Produits");
  });
});
