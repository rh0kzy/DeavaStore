import { describe, expect, it } from "vitest";
import { LOW_STOCK_THRESHOLD, stockLabel, stockLevel } from "@/lib/stock";

describe("stockLevel", () => {
  it("treats zero and negative stock as out", () => {
    expect(stockLevel(0)).toBe("out");
    expect(stockLevel(-3)).toBe("out");
  });

  it("treats 1 to 4 units as low stock", () => {
    expect(stockLevel(1)).toBe("low");
    expect(stockLevel(4)).toBe("low");
  });

  it("treats the threshold and above as in stock", () => {
    expect(stockLevel(LOW_STOCK_THRESHOLD)).toBe("in");
    expect(stockLevel(12)).toBe("in");
  });

  it("treats non-numeric stock as out", () => {
    expect(stockLevel(NaN)).toBe("out");
  });
});

describe("stockLabel", () => {
  it("labels each level", () => {
    expect(stockLabel(0)).toBe("Out of stock");
    expect(stockLabel(4)).toBe("Low stock");
    expect(stockLabel(5)).toBe("In stock");
  });
});
