// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderFr } from "@/test/frRender";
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
  colors: [{ name: "Noir", hex: "#111111" }],
};

async function openEdit() {
  renderFr(<ProductsPage />);
  await vi.waitFor(() => expect(screen.getByText("Collier")).toBeTruthy());
  fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
  return screen.getByLabelText("Couleurs (facultatif)") as HTMLTextAreaElement;
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mocks.isAdmin.mockResolvedValue(true);
  mocks.getAllProducts.mockResolvedValue([product]);
  mocks.saveProduct.mockResolvedValue(undefined);
});

describe("admin product colors", () => {
  it("loads existing colors and saves edited colors", async () => {
    const textarea = await openEdit();
    expect(textarea.value).toBe("Noir #111111");
    fireEvent.change(textarea, { target: { value: "Noir #111111\nArgent #c0c0c0" } });
    fireEvent.submit(textarea.closest("form")!);
    await vi.waitFor(() => expect(mocks.saveProduct).toHaveBeenCalled());
    expect(mocks.saveProduct).toHaveBeenCalledWith(expect.objectContaining({
      colors: [{ name: "Noir", hex: "#111111" }, { name: "Argent", hex: "#c0c0c0" }],
    }), "collier");
  });

  it("shows a translated error and saves nothing for an invalid hex code", async () => {
    const textarea = await openEdit();
    fireEvent.change(textarea, { target: { value: "Noir #12" } });
    fireEvent.submit(textarea.closest("form")!);
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toContain("hexadécimal"));
    expect(mocks.saveProduct).not.toHaveBeenCalled();
  });
});
