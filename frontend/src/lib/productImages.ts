import type { Product } from "./types";

/** Product photos shipped in public/images, used until Firestore has real imageUrls. */
export const LOCAL_PRODUCT_IMAGES = [
  "garnet-locket.jpg",
  "silver-wing-choker.jpg",
  "velvet-cameo.jpg",
  "antique-pocket-watch.jpg",
  "black-pocket-watch.jpg",
  "star-charms.jpg",
  "winged-hair-stick.jpg",
  "lilac-bag.jpg",
  "black-bag.jpg",
  "skulls-belt.jpg",
] as const;

/** Exact slugs/ids from the original static storefront. */
const EXACT_IMAGES: Record<string, string> = {
  "garnet-locket": "garnet-locket.jpg",
  "garnet-locket-necklace": "garnet-locket.jpg",
  "silver-wing-choker": "silver-wing-choker.jpg",
  "velvet-cameo": "velvet-cameo.jpg",
  "velvet-ribbon-cameo": "velvet-cameo.jpg",
  "antique-pocket-watch": "antique-pocket-watch.jpg",
  "antique-pocket-watch-pendant": "antique-pocket-watch.jpg",
  "black-pocket-watch": "black-pocket-watch.jpg",
  "black-roman-pocket-watch": "black-pocket-watch.jpg",
  "star-charms": "star-charms.jpg",
  "star-bag-charm-set": "star-charms.jpg",
  "winged-hair-stick": "winged-hair-stick.jpg",
  "lilac-bag": "lilac-bag.jpg",
  "studded-lilac-shoulder-bag": "lilac-bag.jpg",
  "black-bag": "black-bag.jpg",
  "black-studded-bag": "black-bag.jpg",
  "skulls-belt": "skulls-belt.jpg",
  "three-skulls-belt": "skulls-belt.jpg",
};

/** Ordered keyword rules for slugs/names that are not in the exact map. */
const KEYWORD_IMAGES: { pattern: RegExp; file: string }[] = [
  { pattern: /garnet|locket/, file: "garnet-locket.jpg" },
  { pattern: /cameo|velvet/, file: "velvet-cameo.jpg" },
  { pattern: /hair|hairpin/, file: "winged-hair-stick.jpg" },
  { pattern: /choker|wing/, file: "silver-wing-choker.jpg" },
  { pattern: /antique/, file: "antique-pocket-watch.jpg" },
  { pattern: /watch/, file: "black-pocket-watch.jpg" },
  { pattern: /star|charm/, file: "star-charms.jpg" },
  { pattern: /lilac/, file: "lilac-bag.jpg" },
  { pattern: /skull|belt/, file: "skulls-belt.jpg" },
  { pattern: /bag/, file: "black-bag.jpg" },
];

function stableIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return hash % LOCAL_PRODUCT_IMAGES.length;
}

/** Always returns a path to one of the shipped local photos. */
export function fallbackImageFor(product: Pick<Product, "id" | "slug" | "name">): string {
  const slug = String(product.slug ?? "").toLowerCase();
  const id = String(product.id ?? "").toLowerCase();
  const label = `${slug} ${product.name ?? ""}`.toLowerCase();

  const exact = EXACT_IMAGES[slug] || EXACT_IMAGES[id];
  if (exact) return "/images/" + exact;

  const keyword = KEYWORD_IMAGES.find(rule => rule.pattern.test(label));
  if (keyword) return "/images/" + keyword.file;

  // Unknown products still get a stable, real photo instead of an empty tile.
  const seed = `${slug}|${id}|${product.name ?? ""}`.toLowerCase();
  return "/images/" + LOCAL_PRODUCT_IMAGES[stableIndex(seed)];
}

/** All product photos: Firestore imageUrls, or the local fallback as one photo. */
export function productImageUrls(product: Product): string[] {
  return product.imageUrls?.length ? product.imageUrls : [fallbackImageFor(product)];
}

/** Firestore photo first, local fallback second. */
export function productImageUrl(product: Product): string {
  return productImageUrls(product)[0];
}
