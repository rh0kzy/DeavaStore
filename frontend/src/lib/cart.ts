import type { CartItem } from "./types";

/** Stable identity for a cart line: the same product with two options is two lines. */
export function cartLineKey(item: Pick<CartItem, "product" | "option">): string {
  return item.product.id + "::" + (item.option ?? "");
}
