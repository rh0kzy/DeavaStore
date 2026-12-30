// Firestore emulator rule tests for the guest-checkout contract.
// Run with: npm run test:rules  (firebase emulators:exec --only firestore ...)
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { serverTimestamp } from "firebase/firestore";
import {
  initializeTestEnvironment,
  assertFails,
  assertSucceeds,
} from "@firebase/rules-unit-testing";

const PROJECT = "demo-deavastore";
let testEnv;

const RULES = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8");

const ADMIN_UID = "admin-uid";
const SHOPPER_UID = "shopper-uid";

const product = (price, stock, name = "Test necklace") => ({
  name, slug: "p", category: "Necklaces", price, description: "", specs: [],
  imageUrls: [], stock, active: true, createdAt: 1, updatedAt: 1,
});

const order = (items, subtotal, delivery, total, phone = "0555123456", customerId = "guest", userId = undefined) => ({
  customerId,
  ...(userId ? { userId } : {}),
  customer: { name: "Amina", phone },
  items,
  subtotal, delivery, total,
  status: "pending", wilaya: "Alger", address: "12 rue test",
  deliveryMethod: "domicile", createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
});

const item = (productId = "p", price = 1000, qty = 1, name = "Test necklace", option = undefined) =>
  ({ productId, name, price, qty, ...(option !== undefined ? { option } : {}) });

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT,
    firestore: { rules: RULES },
  });
  const admin = testEnv.authenticatedContext(ADMIN_UID).firestore();
  await testEnv.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc(`admins/${ADMIN_UID}`).set({ role: "admin" });
    await db.doc("config/delivery").set({
      fees: {
        Alger: "400,250", Unknown: "null,null",
      },
    });
    await db.doc("products/p").set(product(1000, 10));
    await db.doc("products/p2").set(product(2000, 5, "Other necklace"));
  });
  assert.ok(admin);
});

after(async () => { await testEnv?.cleanup(); });

async function guestTx(writes) {
  const db = testEnv.unauthenticatedContext().firestore();
  return db.runTransaction(async tx => {
    for (const { ref, data, mode } of writes) {
      if (mode === "set") tx.set(db.doc(ref), data);
      else tx.update(db.doc(ref), data);
    }
  });
}

async function userTx(writes) {
  const db = testEnv.authenticatedContext(SHOPPER_UID).firestore();
  return db.runTransaction(async tx => {
    for (const { ref, data, mode } of writes) {
      if (mode === "set") tx.set(db.doc(ref), data);
      else tx.update(db.doc(ref), data);
    }
  });
}

const setOrder = (id, data) => ({ ref: `orders/${id}`, data, mode: "set" });
const decStock = (id, stock, orderId) =>
  ({ ref: `products/${id}`, data: { stock, stockOrderId: orderId }, mode: "update" });

test("valid guest order with matching stock writes is accepted", async () => {
  await assertSucceeds(guestTx([
    setOrder("guest-ok", order([item("p", 1000, 2)], 2000, 400, 2400)),
    decStock("p", 8, "guest-ok"),
  ]));
});

test("tampered total (free delivery) is rejected", async () => {
  await assertFails(guestTx([
    setOrder("tamper-total", order([item()], 1000, 0, 1000)),
    decStock("p", 7, "tamper-total"),
  ]));
});

test("tampered item price is rejected", async () => {
  await assertFails(guestTx([
    setOrder("tamper-price", order([item("p", 1)], 1, 400, 401)),
    decStock("p", 6, "tamper-price"),
  ]));
});

test("tampered item name is rejected", async () => {
  await assertFails(guestTx([
    setOrder("tamper-name", order([item("p", 1000, 1, "Fake")], 1000, 400, 1400)),
    decStock("p", 5, "tamper-name"),
  ]));
});

test("standalone stock decrement (no order in transaction) is rejected", async () => {
  await assertFails(guestTx([decStock("p", 4, "ghost-order")]));
});

test("stock increase is rejected even with a matching order reference", async () => {
  await assertFails(guestTx([
    setOrder("increase", order([item()], 1000, 400, 1400)),
    decStock("p", 99, "increase"),
  ]));
});

test("stock decrement larger than the ordered quantity is rejected", async () => {
  await assertFails(guestTx([
    setOrder("over-decrement", order([item()], 1000, 400, 1400)),
    decStock("p", 0, "over-decrement"),
  ]));
});

test("guest cannot read orders", async () => {
  const db = testEnv.authenticatedContext(SHOPPER_UID).firestore();
  await assertFails(db.doc("orders/guest-ok").get());
  await assertFails(db.collection("orders").get());
});

test("admin can read orders", async () => {
  const db = testEnv.authenticatedContext(ADMIN_UID).firestore();
  await assertSucceeds(db.doc("orders/guest-ok").get());
  await assertSucceeds(db.collection("orders").get());
});


test("valid user order with matching stock writes is accepted", async () => {
  await testEnv.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc("products/p").update({ stock: 10 });
  });
  await assertSucceeds(userTx([
    setOrder("user-ok", order([item("p", 1000, 2)], 2000, 400, 2400, "0555123456", "guest", SHOPPER_UID)),
    decStock("p", 8, "user-ok"),
  ]));
});

test("user order with mismatched customerId is rejected", async () => {
  await assertFails(userTx([
    setOrder("user-bad", order([item("p", 1000, 1)], 1000, 400, 1400, "0555123456", "guest", "someone-else")),
    decStock("p", 9, "user-bad"),
  ]));
});

test("shopper can read own order", async () => {
  const db = testEnv.authenticatedContext(SHOPPER_UID).firestore();
  await assertSucceeds(db.doc("orders/user-ok").get());
});

test("shopper cannot read another user's order", async () => {
  const db = testEnv.authenticatedContext(SHOPPER_UID).firestore();
  await assertFails(db.doc("orders/guest-ok").get());
});

test("shopper cannot read orders collection", async () => {
  const db = testEnv.authenticatedContext(SHOPPER_UID).firestore();
  // collection listing is admin-only; a single get on own doc is allowed instead
  await assertFails(db.collection("orders").get());
});

test("guest cannot update or delete orders", async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(db.doc("orders/guest-ok").update({ status: "delivered" }));
  await assertFails(db.doc("orders/guest-ok").delete());
});

test("invalid phone is rejected", async () => {
  await assertFails(guestTx([
    setOrder("bad-phone", order([item()], 1000, 400, 1400, "1234")),
    decStock("p", 3, "bad-phone"),
  ]));
});

test("unserved wilaya is rejected", async () => {
  const bad = { ...order([item()], 1000, 400, 1400), wilaya: "Unknown" };
  await assertFails(guestTx([
    setOrder("bad-wilaya", bad),
    decStock("p", 2, "bad-wilaya"),
  ]));
});

test("duplicate option lines with a mismatched stock decrement are rejected", async () => {
  await assertFails(guestTx([
    setOrder("dupes", order([
      item("p", 1000, 1, "Test necklace", "Black"),
      item("p", 1000, 1, "Test necklace", "Silver"),
    ], 2000, 400, 2400)),
    decStock("p", 7, "dupes"),
  ]));
});

test("order missing a stock write for an item is rejected", async () => {
  await assertFails(guestTx([
    setOrder("no-stock-write", order([item("p2", 2000, 1, "Other necklace")], 2000, 400, 2400)),
  ]));
});

test("two-item order decrements both products correctly", async () => {
  await assertSucceeds(guestTx([
    setOrder("two-items", order([
      item("p", 1000, 2), item("p2", 2000, 1, "Other necklace"),
    ], 4000, 400, 4400)),
    decStock("p", 6, "two-items"),
    decStock("p2", 4, "two-items"),
  ]));
});

test("same product with two options is accepted when stock decrements by the total quantity", async () => {
  await testEnv.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc("products/p").update({ stock: 10 });
  });
  await assertSucceeds(guestTx([
    setOrder("two-options", order([
      item("p", 1000, 1, "Test necklace", "Black"),
      item("p", 1000, 2, "Test necklace", "Silver"),
    ], 3000, 400, 3400)),
    decStock("p", 7, "two-options"),
  ]));
});

test("order line with a non-string option is rejected", async () => {
  await assertFails(guestTx([
    setOrder("bad-option-type", order([
      { ...item(), option: 42 },
    ], 1000, 400, 1400)),
    decStock("p", 9, "bad-option-type"),
  ]));
});

test("order line with an empty or too-long option is rejected", async () => {
  await assertFails(guestTx([
    setOrder("empty-option", order([
      { ...item(), option: "" },
    ], 1000, 400, 1400)),
    decStock("p", 9, "empty-option"),
  ]));
  await assertFails(guestTx([
    setOrder("long-option", order([
      { ...item(), option: "x".repeat(61) },
    ], 1000, 400, 1400)),
    decStock("p", 9, "long-option"),
  ]));
});

test("four option lines across two products are accepted within the rules budget", async () => {
  await testEnv.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc("products/p").update({ stock: 10 });
    await db.doc("products/p2").update({ stock: 10 });
  });
  await assertSucceeds(guestTx([
    setOrder("four-lines", order([
      item("p", 1000, 1, "Test necklace", "Black"),
      item("p", 1000, 2, "Test necklace", "Silver"),
      item("p2", 2000, 1, "Other necklace", "Large"),
      item("p2", 2000, 1, "Other necklace", "Small"),
    ], 7000, 400, 7400)),
    decStock("p", 7, "four-lines"),
    decStock("p2", 8, "four-lines"),
  ]));
});

test("four distinct products order is accepted within the rules budget", async () => {
  await testEnv.withSecurityRulesDisabled(async ctx => {
    const db = ctx.firestore();
    await db.doc("products/p").update({ stock: 10 });
    await db.doc("products/p2").update({ stock: 10 });
    await db.doc("products/p3").set(product(3000, 10, "Third necklace"));
    await db.doc("products/p4").set(product(4000, 10, "Fourth necklace"));
  });
  await assertSucceeds(guestTx([
    setOrder("four-distinct", order([
      item("p", 1000, 1), item("p2", 2000, 1, "Other necklace"),
      item("p3", 3000, 1, "Third necklace"), item("p4", 4000, 1, "Fourth necklace"),
    ], 10000, 400, 10400)),
    decStock("p", 9, "four-distinct"),
    decStock("p2", 9, "four-distinct"),
    decStock("p3", 9, "four-distinct"),
    decStock("p4", 9, "four-distinct"),
  ]));
});

test("one stock decrement cannot back two orders in the same transaction", async () => {
  await testEnv.withSecurityRulesDisabled(async ctx => {
    await ctx.firestore().doc("products/p").update({ stock: 10 });
  });
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(db.runTransaction(async tx => {
    tx.set(db.doc("orders/phantom-a"), order([item("p", 1000, 1)], 1000, 400, 1400));
    tx.set(db.doc("orders/phantom-b"), order([item("p", 1000, 1)], 1000, 400, 1400));
    tx.update(db.doc("products/p"), { stock: 9, stockOrderId: "phantom-a" });
  }));
});

test("orders with missing required fields are rejected", async () => {
  const missingPhone = order([item()], 1000, 400, 1400);
  delete missingPhone.customer.phone;
  await assertFails(guestTx([
    setOrder("missing-phone", missingPhone),
    decStock("p", 9, "missing-phone"),
  ]));
  const missingQty = { productId: "p", name: "Test necklace", price: 1000 };
  await assertFails(guestTx([
    setOrder("missing-qty", order([missingQty], 1000, 400, 1400)),
    decStock("p", 9, "missing-qty"),
  ]));
});

test("customer cannot delete their own order", async () => {
  const db = testEnv.authenticatedContext(SHOPPER_UID).firestore();
  await assertFails(db.doc("orders/user-ok").delete());
});

test("admin can delete an order", async () => {
  const db = testEnv.authenticatedContext(ADMIN_UID).firestore();
  await assertSucceeds(db.doc("orders/guest-ok").delete());
});
