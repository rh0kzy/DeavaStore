import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("checkout cart", () => {
  const source = readFileSync(new URL("./page.tsx", import.meta.url), "utf8");

  it("lets the customer change quantities", () => {
    expect(source).toContain("const { items, subtotal, clear, setQty, remove } = useCart();");
    expect(source).toContain('aria-label={"Decrease quantity of " + i.product.name}');
    expect(source).toContain('aria-label={"Increase quantity of " + i.product.name}');
    expect(source).toContain("onClick={() => setQty(i.product.id, i.qty - 1)}");
    expect(source).toContain("onClick={() => setQty(i.product.id, i.qty + 1)}");
  });

  it("shows each product photo in the cart", () => {
    expect(source).toContain('import { productImageUrl } from "@/lib/productImages";');
    expect(source).toContain('<img className="cart-line-photo" src={productImageUrl(i.product)} alt={i.product.name} loading="lazy" />');
  });

  it("lets the customer remove a product", () => {
    expect(source).toContain('aria-label={"Remove " + i.product.name + " from cart"}');
    expect(source).toContain("onClick={() => remove(i.product.id)}");
  });

  it("never steps below one or above the available stock", () => {
    expect(source).toContain("disabled={i.qty <= 1}");
    expect(source).toContain("disabled={i.qty >= i.product.stock}");
  });

  it("confirms the order was received by WhatsApp", () => {
    expect(source).toContain("Your order has been received.");
    expect(source).toContain("a call on WhatsApp to confirm it.");
    expect(source).toContain("await placeOrder(");
    expect(source).toContain("clear(); setDone(true);");
    expect(source.indexOf("await placeOrder(")).toBeLessThan(source.indexOf("clear(); setDone(true);"));
    expect(source).not.toMatch(/catch \(err\) \{[^}]*setDone\(true\)/);
  });
});
