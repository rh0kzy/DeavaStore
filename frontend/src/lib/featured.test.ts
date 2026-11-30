import { describe, it, expect } from "vitest";
import { pickCategoryMix } from "@/lib/featured";
import type { Category, Product } from "@/lib/types";

function product(id: string, category: Category): Product {
  return {
    id,
    name: id,
    slug: id,
    category,
    price: 1000,
    description: "",
    specs: [],
    imageUrls: [],
    stock: 10,
    active: true,
  };
}

describe("pickCategoryMix", () => {
  it("represents every distinct category in the catalogue", () => {
    const products = [
      product("a", "Bags"),
      product("b", "Bags"),
      product("c", "Necklaces"),
      product("d", "Belts"),
    ];
    const picked = pickCategoryMix(products);
    expect(new Set(picked.map(p => p.category))).toEqual(new Set(["Bags", "Necklaces", "Belts"]));
    expect(picked[0].id).toBe("a");
    expect(picked).toContainEqual(product("c", "Necklaces"));
    expect(picked).toContainEqual(product("d", "Belts"));
  });

  it("respects the cap and fills remaining slots in original order", () => {
    const products = [
      product("a", "Bags"),
      product("b", "Bags"),
      product("c", "Bags"),
      product("d", "Bags"),
      product("e", "Bags"),
    ];
    expect(pickCategoryMix(products, 3).map(p => p.id)).toEqual(["a", "b", "c"]);
    expect(pickCategoryMix(products)).toHaveLength(5);
  });

  it("uses the default limit of eight", () => {
    const products = Array.from({ length: 12 }, (_, i) => product("p" + i, "Bags"));
    expect(pickCategoryMix(products)).toHaveLength(8);
  });

  it("never returns duplicate ids", () => {
    const products = [
      product("a", "Bags"),
      product("a", "Necklaces"),
      product("b", "Bags"),
      product("c", "Necklaces"),
    ];
    const picked = pickCategoryMix(products, 4);
    expect(new Set(picked.map(p => p.id)).size).toBe(picked.length);
    expect(picked.map(p => p.id)).toEqual(["a", "c", "b"]);
    expect(new Set(picked.map(p => p.category))).toEqual(new Set(["Bags", "Necklaces"]));
  });

  it("raises the effective limit when categories outnumber the limit", () => {
    const products = [
      product("a", "Bags"),
      product("b", "Necklaces"),
      product("c", "Belts"),
      product("d", "Bags"),
    ];
    const picked = pickCategoryMix(products, 2);
    expect(picked).toHaveLength(3);
    expect(new Set(picked.map(p => p.category))).toEqual(new Set(["Bags", "Necklaces", "Belts"]));
  });

  it("handles empty input", () => {
    expect(pickCategoryMix([])).toEqual([]);
    expect(pickCategoryMix([], 2)).toEqual([]);
  });

  it("does not mutate the input array or its products", () => {
    const products = [
      product("a", "Bags"),
      product("b", "Bags"),
      product("c", "Necklaces"),
    ];
    const before = JSON.stringify(products);
    const picked = pickCategoryMix(products, 2);
    expect(JSON.stringify(products)).toBe(before);
    expect(picked).not.toBe(products);
  });
});
