import { beforeEach, describe, it, expect, vi } from "vitest";
import { slugify, productDocument, saveProduct, subscribeAllProducts } from "@/lib/products";
import type { Product } from "@/lib/types";

const { tx, onSnapshotMock } = vi.hoisted(() => ({
  tx: { get: vi.fn(), set: vi.fn(), delete: vi.fn() },
  onSnapshotMock: vi.fn(),
}));

vi.mock("@/lib/firebase", () => ({ db: () => ({}) }));
vi.mock("firebase/firestore", () => ({
  doc: (_db: unknown, ...segments: string[]) => ({ path: segments.join("/") }),
  runTransaction: (_db: unknown, fn: (transaction: typeof tx) => Promise<void>) => fn(tx),
  collection: vi.fn(),
  getDocs: vi.fn(),
  onSnapshot: onSnapshotMock,
  query: vi.fn(),
  where: vi.fn(),
  getDoc: vi.fn(),
  deleteDoc: vi.fn(),
}));

const base: Omit<Product, "id"> = {
  name: "Collier grenat", slug: "collier-grenat", category: "Necklaces", price: 4500,
  description: "", specs: [], imageUrls: [], stock: 3, active: true,
};

beforeEach(() => {
  tx.get.mockReset();
  tx.set.mockReset();
  tx.delete.mockReset();
  onSnapshotMock.mockReset();
});

describe("slugify", () => {
  it("lowercases, folds accents and replaces spaces", () => {
    expect(slugify("Sétif Pendentif  N°1")).toBe("setif-pendentif-n-1");
  });
  it("trims separators", () => {
    expect(slugify("  Bags & Belts  ")).toBe("bags-belts");
  });
});

describe("productDocument", () => {
  it("omits optional fields when absent", () => {
    const doc = productDocument(base, 1000);
    expect(doc).not.toHaveProperty("oldPrice");
    expect(doc).not.toHaveProperty("tag");
    expect(doc).toMatchObject({ slug: "collier-grenat", price: 4500, stock: 3, createdAt: 1000, updatedAt: 1000 });
  });
  it("keeps optional fields when provided", () => {
    const doc = productDocument({
      ...base, oldPrice: 6000, tag: "New",
      options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }, { name: "Large", imageUrl: "https://example.test/large.jpg" }],
    }, 2000);
    expect(doc).toMatchObject({
      oldPrice: 6000,
      tag: "New",
      options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }, { name: "Large", imageUrl: "https://example.test/large.jpg" }],
    });
  });
  it("omits empty options", () => {
    expect(productDocument({ ...base, options: [] }, 1000)).not.toHaveProperty("options");
  });
});

describe("subscribeAllProducts", () => {
  it("maps Firestore docs including inactive products and options", () => {
    const unsub = vi.fn();
    const onChange = vi.fn();
    onSnapshotMock.mockImplementation((_ref: unknown, next: (snap: unknown) => void) => {
      next({ docs: [
        { id: "p1", data: () => ({ name: "Collier", slug: "collier", category: "Necklaces", price: 1500, stock: 3, active: false, options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }] }) },
      ] });
      return unsub;
    });
    const result = subscribeAllProducts(onChange);
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ id: "p1", name: "Collier", stock: 3, active: false, options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }] }),
    ]);
    expect(result).toBe(unsub);
  });
});

describe("saveProduct", () => {
  it("creates a product when the slug is free", async () => {
    tx.get.mockResolvedValue({ exists: () => false });
    await saveProduct(base);
    expect(tx.set).toHaveBeenCalledWith({ path: "products/collier-grenat" }, expect.objectContaining({ name: "Collier grenat" }));
    expect(tx.delete).not.toHaveBeenCalled();
  });

  it("refuses to overwrite a different product with the same slug", async () => {
    tx.get.mockResolvedValue({ exists: () => true });
    await expect(saveProduct(base)).rejects.toThrow(/already uses the slug/);
    expect(tx.set).not.toHaveBeenCalled();
    expect(tx.delete).not.toHaveBeenCalled();
  });

  it("allows updating the product when the slug is unchanged", async () => {
    tx.get.mockResolvedValue({ exists: () => true });
    await saveProduct(base, "collier-grenat");
    expect(tx.set).toHaveBeenCalledWith({ path: "products/collier-grenat" }, expect.any(Object));
    expect(tx.delete).not.toHaveBeenCalled();
  });

  it("allows updating the same slug and renames atomically", async () => {
    tx.get.mockResolvedValue({ exists: () => false });
    await saveProduct({ ...base, slug: "new-slug" }, "collier-grenat");
    expect(tx.set).toHaveBeenCalledWith({ path: "products/new-slug" }, expect.objectContaining({ slug: "new-slug" }));
    expect(tx.delete).toHaveBeenCalledWith({ path: "products/collier-grenat" });
  });
});
