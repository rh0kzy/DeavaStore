import type { Product } from "./types";

/** Pick a curated mix that shows every category before filling up to the limit. */
export function pickCategoryMix(products: Product[], limit = 8): Product[] {
  const chosen: Product[] = [];
  const seen = new Set<string>();
  const covered = new Set<string>();

  for (const product of products) {
    if (covered.has(product.category) || seen.has(product.id)) continue;
    covered.add(product.category);
    seen.add(product.id);
    chosen.push(product);
  }

  // Catalogues with more categories than slots still get one of each.
  const effectiveLimit = Math.max(limit, covered.size);

  for (const product of products) {
    if (chosen.length >= effectiveLimit) break;
    if (seen.has(product.id)) continue;
    seen.add(product.id);
    chosen.push(product);
  }

  return chosen;
}
