// @vitest-environment jsdom
import { fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderFr } from "@/test/frRender";
import type { Product } from "@/lib/types";

const mocks = vi.hoisted(() => ({
  getAllProducts: vi.fn(),
  saveProduct: vi.fn(),
  deleteProduct: vi.fn(),
  isAdmin: vi.fn(),
  getIdToken: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock("next/image", () => ({ default: (props: Record<string, unknown>) => <img {...props} /> }));
vi.mock("next/navigation", () => ({ usePathname: () => "/admin/products" }));
vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { uid: "admin-uid", email: "admin@deava.test", getIdToken: mocks.getIdToken },
    loading: false, logout: vi.fn(),
  }),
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

const existing = [
  "https://res.cloudinary.com/demo/image/upload/one.jpg",
  "https://res.cloudinary.com/demo/image/upload/two.jpg",
];
const product: Product = {
  id: "p1", name: "Collier", slug: "collier", category: "Necklaces", price: 1500,
  description: "", specs: [], imageUrls: existing, stock: 5, active: true,
};

function mockUploads(urls: string[]) {
  let index = 0;
  const fetchMock = vi.fn(async (input: unknown) => {
    const url = String(input);
    if (url === "/api/cloudinary/sign") {
      return {
        ok: true, status: 200,
        json: async () => ({ cloudName: "demo", apiKey: "key", timestamp: 1, signature: "sig", folder: "deavastore/products", publicId: "pub", expiresIn: 60 }),
      };
    }
    const secure = urls[index] ?? urls[urls.length - 1];
    index += 1;
    return { ok: true, status: 200, json: async () => ({ secure_url: secure }) };
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function setInputFiles(input: HTMLInputElement, files: File[]) {
  Object.defineProperty(input, "files", { value: files, configurable: true });
  fireEvent.change(input);
}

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
  mocks.getIdToken.mockResolvedValue("token");
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("admin product multiple photos", () => {
  it("shows existing photos with a main badge and saves after removing one", async () => {
    const { container } = await openEdit();
    expect(container.querySelectorAll(".admin-image-item")).toHaveLength(2);
    expect(screen.getByTitle("Photo principale")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Retirer la photo 2" }));
    expect(container.querySelectorAll(".admin-image-item")).toHaveLength(1);
    submitForm();
    await vi.waitFor(() => expect(mocks.saveProduct).toHaveBeenCalled());
    expect(mocks.saveProduct).toHaveBeenCalledWith(expect.objectContaining({
      imageUrls: [existing[0]],
    }), "collier");
  });

  it("accepts selecting several photos and appends each uploaded URL", async () => {
    const fetchMock = mockUploads([
      "https://res.cloudinary.com/demo/image/upload/new1.jpg",
      "https://res.cloudinary.com/demo/image/upload/new2.jpg",
    ]);
    const { container } = await openEdit();
    const input = container.querySelector<HTMLInputElement>("#product-image")!;
    expect(input.multiple).toBe(true);
    const files = [
      new File(["a"], "first.jpg", { type: "image/jpeg" }),
      new File(["b"], "second.png", { type: "image/png" }),
    ];
    setInputFiles(input, files);
    expect(screen.getByText("first.jpg")).toBeTruthy();
    expect(screen.getByText("second.png")).toBeTruthy();
    submitForm();
    await vi.waitFor(() => expect(mocks.saveProduct).toHaveBeenCalled());
    expect(mocks.saveProduct).toHaveBeenCalledWith(expect.objectContaining({
      imageUrls: [
        existing[0],
        existing[1],
        "https://res.cloudinary.com/demo/image/upload/new1.jpg",
        "https://res.cloudinary.com/demo/image/upload/new2.jpg",
      ],
    }), "collier");
    expect(fetchMock.mock.calls.filter(call => call[0] === "/api/cloudinary/sign")).toHaveLength(2);
  });

  it("rejects more than eight photos for a product", async () => {
    mocks.getAllProducts.mockResolvedValue([{
      ...product,
      imageUrls: Array.from({ length: 8 }, (_, i) => `https://example.test/${i}.jpg`),
    }]);
    const { container } = await openEdit();
    const input = container.querySelector<HTMLInputElement>("#product-image")!;
    setInputFiles(input, [new File(["x"], "extra.jpg", { type: "image/jpeg" })]);
    submitForm();
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toContain("au maximum 8 photos"));
    expect(mocks.saveProduct).not.toHaveBeenCalled();
  });
});
