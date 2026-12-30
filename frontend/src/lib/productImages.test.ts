import { describe, expect, it } from "vitest";
import { fallbackImageFor, productImageUrl, productImageUrls, LOCAL_PRODUCT_IMAGES } from "./productImages";
import type { Product } from "./types";

function makeProduct(slug: string, name: string, imageUrls: string[] = []): Product {
  return {
    id: slug,
    slug,
    name,
    category: "Necklaces",
    price: 1000,
    description: "",
    specs: [],
    imageUrls,
    stock: 1,
    active: true,
    createdAt: 0,
  };
}

describe("fallbackImageFor", () => {
  it("maps the original catalogue slugs to their local photos", () => {
    const cases: [string, string, string][] = [
      ["garnet-locket-necklace", "Garnet Locket Necklace", "garnet-locket.jpg"],
      ["silver-wing-choker", "Silver Wing Choker", "silver-wing-choker.jpg"],
      ["velvet-ribbon-cameo", "Velvet Ribbon Cameo", "velvet-cameo.jpg"],
      ["antique-pocket-watch-pendant", "Antique Pocket Watch Pendant", "antique-pocket-watch.jpg"],
      ["black-roman-pocket-watch", "Black Roman Pocket Watch", "black-pocket-watch.jpg"],
      ["star-bag-charm-set", "Star Bag Charm Set", "star-charms.jpg"],
      ["winged-hair-stick", "Winged Hair Stick", "winged-hair-stick.jpg"],
      ["studded-lilac-shoulder-bag", "Studded Lilac Shoulder Bag", "lilac-bag.jpg"],
      ["black-studded-bag", "Black Studded Bag", "black-bag.jpg"],
      ["three-skulls-belt", "Three Skulls Belt", "skulls-belt.jpg"],
    ];
    for (const [slug, name, file] of cases) {
      expect(fallbackImageFor(makeProduct(slug, name))).toBe("/images/" + file);
    }
  });

  it("recognises unfamiliar slugs by keyword and puts charms before bags", () => {
    expect(fallbackImageFor(makeProduct("my-lilac-bag", "Lilac bag"))).toBe("/images/lilac-bag.jpg");
    expect(fallbackImageFor(makeProduct("puffy-star-set", "Star charms"))).toBe("/images/star-charms.jpg");
    expect(fallbackImageFor(makeProduct("something", "Skull belt"))).toBe("/images/skulls-belt.jpg");
  });

  it("always picks a shipped photo, deterministically, for unknown products", () => {
    const a = fallbackImageFor(makeProduct("mystery-item", "Mystery item"));
    const b = fallbackImageFor(makeProduct("mystery-item", "Mystery item"));
    expect(a).toBe(b);
    expect(LOCAL_PRODUCT_IMAGES.some(file => a === "/images/" + file)).toBe(true);
  });
});

describe("productImageUrl", () => {
  it("prefers a Firestore image URL when one exists", () => {
    expect(productImageUrl(makeProduct("black-bag", "Bag", ["https://example.test/photo.jpg"])))
      .toBe("https://example.test/photo.jpg");
  });

  it("falls back to a local photo when imageUrls is empty", () => {
    expect(productImageUrl(makeProduct("black-bag", "Bag"))).toBe("/images/black-bag.jpg");
  });
});

describe("productImageUrls", () => {
  it("returns every stored photo in order", () => {
    const urls = ["https://example.test/one.jpg", "https://example.test/two.jpg"];
    expect(productImageUrls(makeProduct("black-bag", "Bag", urls))).toEqual(urls);
  });

  it("returns the single local fallback when no photo is stored", () => {
    expect(productImageUrls(makeProduct("black-bag", "Bag"))).toEqual(["/images/black-bag.jpg"]);
  });
});
