import type { CartItem } from "./types";

/** Stable identity for a cart line: the same product in two colors is two lines. */
export function cartLineKey(item: Pick<CartItem, "product" | "color">): string {
  return item.product.id + "::" + (item.color ?? "");
}
