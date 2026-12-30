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

const existingPhoto = "https://res.cloudinary.com/demo/image/upload/noir.jpg";
const product: Product = {
  id: "p1", name: "Collier", slug: "collier", category: "Necklaces", price: 1500,
  description: "", specs: [], imageUrls: [], stock: 5, active: true,
  options: [{ name: "Noir", imageUrl: existingPhoto }],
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

describe("admin product options", () => {
  it("lists existing options and saves a renamed option", async () => {
    const { container } = await openEdit();
    const name = screen.getByLabelText("Nom de l'option 1") as HTMLInputElement;
    expect(name.value).toBe("Noir");
    expect(container.querySelector(".admin-option-thumb")?.getAttribute("src")).toBe(existingPhoto);
    fireEvent.change(name, { target: { value: "Noir brillant" } });
    submitForm();
    await vi.waitFor(() => expect(mocks.saveProduct).toHaveBeenCalled());
    expect(mocks.saveProduct).toHaveBeenCalledWith(expect.objectContaining({
      options: [{ name: "Noir brillant", imageUrl: existingPhoto }],
    }), "collier");
  });

  it("adds an option with a name and uploaded photo", async () => {
    const fetchMock = mockUploads(["https://res.cloudinary.com/demo/image/upload/argent.jpg"]);
    const { container } = await openEdit();
    fireEvent.click(screen.getByRole("button", { name: "Ajouter une option" }));
    expect(container.querySelectorAll(".admin-option-row")).toHaveLength(2);
    fireEvent.change(screen.getByLabelText("Nom de l'option 2"), { target: { value: "Argent" } });
    const file = new File(["photo"], "argent.jpg", { type: "image/jpeg" });
    setInputFiles(container.querySelector<HTMLInputElement>("#option-image-1")!, [file]);
    submitForm();
    await vi.waitFor(() => expect(mocks.saveProduct).toHaveBeenCalled());
    expect(mocks.saveProduct).toHaveBeenCalledWith(expect.objectContaining({
      options: [
        { name: "Noir", imageUrl: existingPhoto },
        { name: "Argent", imageUrl: "https://res.cloudinary.com/demo/image/upload/argent.jpg" },
      ],
    }), "collier");
    const signCalls = fetchMock.mock.calls.filter(call => call[0] === "/api/cloudinary/sign");
    expect(signCalls).toHaveLength(1);
  });

  it("validates missing name, duplicate names, missing photo and caps at five options", async () => {
    await openEdit();
    fireEvent.click(screen.getByRole("button", { name: "Ajouter une option" }));
    submitForm();
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Chaque option doit avoir un nom"));
    expect(mocks.saveProduct).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Nom de l'option 2"), { target: { value: "Noir" } });
    submitForm();
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Les noms d'options doivent être uniques"));

    fireEvent.change(screen.getByLabelText("Nom de l'option 2"), { target: { value: "Argent" } });
    submitForm();
    await vi.waitFor(() => expect(screen.getByRole("alert").textContent).toContain("Chaque option doit avoir une photo"));

    for (let i = 0; i < 3; i += 1) fireEvent.click(screen.getByRole("button", { name: "Ajouter une option" }));
    expect(screen.queryByRole("button", { name: "Ajouter une option" })).toBeNull();
    expect(screen.getAllByLabelText(/Nom de l'option/)).toHaveLength(5);
  });

  it("removes an option and saves no options when the list is emptied", async () => {
    await openEdit();
    fireEvent.click(screen.getByRole("button", { name: "Retirer l'option 1" }));
    expect(screen.queryByLabelText("Nom de l'option 1")).toBeNull();
    submitForm();
    await vi.waitFor(() => expect(mocks.saveProduct).toHaveBeenCalled());
    const saved = mocks.saveProduct.mock.calls[0][0] as { options?: unknown };
    expect(saved.options).toBeUndefined();
  });
});
