import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("product page buy now", () => {
  const source = readFileSync(new URL("./[slug]/page.tsx", import.meta.url), "utf8");

  it("offers a Buy now button next to Add to cart", () => {
    expect(source).toContain(">Add to cart</button>");
    expect(source).toContain(">Buy now</button>");
    expect(source).toContain('onClick={() => { add(product); router.push("/checkout"); }}');
  });

  it("cannot buy an out-of-stock product", () => {
    expect(source).toContain('<button className="btn ghost" disabled={product.stock <= 0} onClick={() => add(product)}>Add to cart</button>');
    expect(source).toContain('<button className="btn red" disabled={product.stock <= 0} onClick={() => { add(product); router.push("/checkout"); }}>Buy now</button>');
  });
});
