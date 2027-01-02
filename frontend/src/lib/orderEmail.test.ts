import { describe, expect, it } from "vitest";
import { buildOrderNotificationEmail } from "@/lib/orderEmail";
import type { Order } from "@/lib/types";

const order: Order = {
  id: "order-12345678abcdefgh",
  customerId: "guest",
  customer: { name: "Amina <b>", phone: "0550123456" },
  items: [
    { productId: "p1", name: "Silver Choker", price: 1500, qty: 1, option: "Black" },
    { productId: "p2", name: "Garnet Locket", price: 2400, qty: 2 },
  ],
  subtotal: 6300,
  delivery: 400,
  total: 6700,
  status: "pending",
  wilaya: "Alger",
  address: "12 rue des Fleurs",
  deliveryMethod: "domicile",
  createdAt: 1000,
  updatedAt: 1000,
};

describe("buildOrderNotificationEmail", () => {
  it("builds a clear subject and plain-text summary", () => {
    const email = buildOrderNotificationEmail(order, "https://deava.store/");
    expect(email.subject).toBe("New order #order-12 — 6 700 DA");
    expect(email.text).toContain("New order #order-12 on Deava Store");
    expect(email.text).toContain("Customer: Amina <b>");
    expect(email.text).toContain("Phone: 0550123456");
    expect(email.text).toContain("Wilaya: Alger");
    expect(email.text).toContain("Address: 12 rue des Fleurs");
    expect(email.text).toContain("Home delivery");
    expect(email.text).toContain("- Silver Choker (Black) × 1 — 1 500 DA");
    expect(email.text).toContain("- Garnet Locket × 2 — 4 800 DA");
    expect(email.text).toContain("Subtotal: 6 300 DA");
    expect(email.text).toContain("Delivery: 400 DA");
    expect(email.text).toContain("Total: 6 700 DA");
    expect(email.text).toContain("Order ID: order-12345678abcdefgh");
    expect(email.text).toContain("https://deava.store/admin/orders");
  });

  it("escapes customer data in the HTML version", () => {
    const email = buildOrderNotificationEmail({
      ...order,
      address: "Door <2> & courtyard",
      items: [
        order.items[0],
        { ...order.items[1], color: "Silver & Gold" },
      ],
    }, "https://deava.store/");
    expect(email.html).toContain("Amina &lt;b&gt;");
    expect(email.html).not.toContain("Amina <b>");
    expect(email.html).toContain("Door &lt;2&gt; &amp; courtyard");
    expect(email.html).toContain("Silver Choker");
    expect(email.html).toContain("(Black)");
    expect(email.html).toContain("(Silver &amp; Gold)");
    expect(email.html).toContain('href="https://deava.store/admin/orders"');
    expect(email.html).toContain('src="cid:deava-logo@deava.store"');
    expect(email.attachments).toEqual([
      { filename: "deava-logo.png", cid: "deava-logo@deava.store", path: expect.stringMatching(/public\/images\/deava-logo\.png$/) },
    ]);
    expect(email.html).toContain('alt="Deava"');
    expect(email.html).toContain("6 700 DA");
  });
});
