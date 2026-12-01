/** Stock at or above this value is considered healthy. */
export const LOW_STOCK_THRESHOLD = 5;

export type StockLevel = "out" | "low" | "in";

/** A product with fewer than 5 units left (but more than zero) is low stock. */
export function stockLevel(stock: number): StockLevel {
  if (!Number.isFinite(stock) || stock <= 0) return "out";
  return stock < LOW_STOCK_THRESHOLD ? "low" : "in";
}

export function stockLabel(stock: number): string {
  const level = stockLevel(stock);
  return level === "out" ? "Out of stock" : level === "low" ? "Low stock" : "In stock";
}
