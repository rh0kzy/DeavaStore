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
  colors: [{ name: "Black", hex: "#111111" }],
};

async function openEdit() {
  const view = renderFr(<ProductsPage />);
  await vi.waitFor(() => expect(screen.getByText("Collier")).toBeTruthy());
  fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
  return view;
}

function submitForm() {
  fireEvent.submit(screen.getByRole("button", { name: "Enregistrer" }).closest("form")!);
}

beforeEach(() => {
  localStorage.clear();
  vi.clearAllMocks();
  mocks.isAdmin.mockResolvedValue(true);
  mocks.getAllProducts.mockResolvedValue([product]);
  mocks.saveProduct.mockResolvedValue(undefined);
});

describe("admin product colors palette", () => {
  it("shows a colors checkbox and twelve palette circles; saves selected colors", async () => {
    const { container } = await openEdit();
    const toggle = screen.getByRole("checkbox", { name: "Couleurs disponibles" }) as HTMLInputElement;
    expect(toggle.checked).toBe(true);
    expect(container.querySelectorAll(".palette-color")).toHaveLength(12);
    expect(screen.getByRole("button", { name: "Noir" }).getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Argent" }).getAttribute("aria-pressed")).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Argent" }));
    expect(screen.getByRole("button", { name: "Argent" }).getAttribute("aria-pressed")).toBe("true");

    submitForm();
    await vi.waitFor(() => expect(mocks.saveProduct).toHaveBeenCalled());
    expect(mocks.saveProduct).toHaveBeenCalledWith(expect.objectContaining({
      colors: [{ name: "Black", hex: "#111111" }, { name: "Silver", hex: "#c0c0c0" }],
    }), "collier");
  });

  it("shows a translated error when colors are enabled but none selected", async () => {
    await openEdit();
    fireEvent.click(screen.getByRole("button", { name: "Noir" }));
    expect(screen.getByRole("button", { name: "Noir" }).getAttribute("aria-pressed")).toBe("false");
    submitForm();
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Sélectionnez au moins une couleur"));
    expect(mocks.saveProduct).not.toHaveBeenCalled();
  });

  it("unchecking colors hides the palette and saves no colors", async () => {
    await openEdit();
    fireEvent.click(screen.getByRole("checkbox", { name: "Couleurs disponibles" }));
    expect(screen.queryByRole("button", { name: "Noir" })).toBeNull();
    submitForm();
    await vi.waitFor(() => expect(mocks.saveProduct).toHaveBeenCalled());
    const saved = mocks.saveProduct.mock.calls[0][0] as { colors?: unknown };
    expect(saved.colors).toBeUndefined();
  });

  it("new products start with colors disabled", async () => {
    renderFr(<ProductsPage />);
    await vi.waitFor(() => expect(screen.getByText("Collier")).toBeTruthy());
    fireEvent.click(screen.getByRole("button", { name: "Créer un produit" }));
    const toggle = screen.getByRole("checkbox", { name: "Couleurs disponibles" }) as HTMLInputElement;
    expect(toggle.checked).toBe(false);
    expect(screen.queryByRole("button", { name: "Noir" })).toBeNull();
  });
});
