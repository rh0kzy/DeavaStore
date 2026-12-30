import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CartItem, Product } from "@/lib/types";

type Tx = {
  get: ReturnType<typeof vi.fn>;
  set: ReturnType<typeof vi.fn>;
  update: ReturnType<typeof vi.fn>;
  delete: ReturnType<typeof vi.fn>;
};

const { tx, runTransactionMock, getDocsMock, onSnapshotMock } = vi.hoisted(() => ({
  tx: { get: vi.fn(), set: vi.fn(), update: vi.fn(), delete: vi.fn() },
  runTransactionMock: vi.fn(),
  getDocsMock: vi.fn(),
  onSnapshotMock: vi.fn(),
}));

vi.mock("@/lib/firebase", () => ({ db: () => ({}) }));
vi.mock("firebase/firestore", () => ({
  collection: vi.fn((_db: unknown, name: string) => ({ path: name })),
  doc: vi.fn((_db: unknown, ...segments: string[]) => ({ path: segments.join("/"), id: segments[segments.length - 1] })),
  runTransaction: (_db: unknown, fn: (t: Tx) => Promise<unknown>) => {
    runTransactionMock(fn);
    return fn(tx);
  },
  serverTimestamp: vi.fn(() => ({ __serverTimestamp: true })),
  deleteField: vi.fn(() => ({ __deleteField: true })),
  onSnapshot: onSnapshotMock,
  where: vi.fn((field: string, op: string, value: unknown) => ({ field, op, value })),
  query: vi.fn((ref: unknown, clause: unknown) => ({ ref, clause })),
  getDocs: getDocsMock,
  updateDoc: vi.fn((ref: unknown, data: unknown) => {
    updateDocSpy(ref, data);
    return Promise.resolve();
  }),
}));

const updateDocSpy = vi.fn();

function product(id: string, overrides: Partial<Product> = {}): Product {
  return {
    id, name: `Product ${id}`, slug: id, category: "Bags", price: 1000,
    description: "", specs: [], imageUrls: [], stock: 10, active: true, ...overrides,
  };
}

function item(p: Product, qty = 1, option?: string): CartItem {
  return { product: p, qty, ...(option ? { option } : {}) };
}

const customer = {
  name: "Amina", phone: "0550123456", wilaya: "Alger", address: " centre", deliveryMethod: "domicile" as const,
};

function snap(data: Record<string, unknown> | null) {
  return { exists: () => data !== null, data: () => data };
}

import { placeOrder, getAllOrders, setOrderStatus, deleteOrder, subscribeAllOrders } from "@/lib/orders";
import { updateDoc } from "firebase/firestore";

beforeEach(() => {
  tx.get.mockReset();
  tx.set.mockReset();
  tx.update.mockReset();
  tx.delete.mockReset();
  runTransactionMock.mockReset();
  getDocsMock.mockReset();
  onSnapshotMock.mockReset();
  updateDocSpy.mockReset();
  vi.mocked(updateDoc).mockClear();
  // default: one product in stock
  tx.get.mockResolvedValue(snap({ name: "Product p1", price: 1500, stock: 10 }));
});

describe("placeOrder", () => {
  it("rejects an empty cart without touching Firestore", async () => {
    await expect(placeOrder(customer, [])).rejects.toThrow(/cart is empty/);
    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("rejects a wilaya without a delivery tariff before the transaction", async () => {
    await expect(placeOrder({ ...customer, wilaya: "Djanet" }, [item(product("p1"))])).rejects.toThrow(/Delivery is not available/);
    expect(runTransactionMock).not.toHaveBeenCalled();
  });

  it("re-reads names and prices from Firestore, never from the client cart", async () => {
    const result = await placeOrder(customer, [item(product("p1", { name: "Hacked name", price: 1 }), 2)]);
    const order = tx.set.mock.calls[0][1];
    expect(order.items).toEqual([{ productId: "p1", name: "Product p1", price: 1500, qty: 2 }]);
    expect(order.subtotal).toBe(3000);
    expect(order.delivery).toBe(400);
    expect(order.total).toBe(3400);
    expect(order.customerId).toBe("guest");
    expect(order.status).toBe("pending");
    expect(result).toBe(tx.set.mock.calls[0][0].id);
  });

  it("aggregates duplicate cart lines into one order line and one stock decrement", async () => {
    await placeOrder(customer, [item(product("p1"), 2), item(product("p1"), 3)]);
    expect(tx.set.mock.calls[0][1].items).toEqual([
      { productId: "p1", name: "Product p1", price: 1500, qty: 5 },
    ]);
    expect(tx.update).toHaveBeenCalledTimes(1);
    expect(tx.update.mock.calls[0][1]).toMatchObject({ stock: 5 });
  });

  it("writes stockOrderId so Firestore rules can tie the decrement to the new order", async () => {
    await placeOrder(customer, [item(product("p1"), 1)]);
    const orderRef = tx.set.mock.calls[0][0];
    expect(tx.update.mock.calls[0][1].stockOrderId).toBe(orderRef.id);
  });

  it("aborts without writing when the stored stock is insufficient", async () => {
    tx.get.mockResolvedValue(snap({ name: "Product p1", price: 1500, stock: 1 }));
    await expect(placeOrder(customer, [item(product("p1"), 3)])).rejects.toThrow(/Not enough stock/);
    expect(tx.set).not.toHaveBeenCalled();
    expect(tx.update).not.toHaveBeenCalled();
  });

  it("aborts when a product no longer exists in Firestore", async () => {
    tx.get.mockResolvedValue(snap(null));
    await expect(placeOrder(customer, [item(product("p1"), 1)])).rejects.toThrow(/no longer available/);
    expect(tx.set).not.toHaveBeenCalled();
  });

  it("uses stopdesk tariff when selected", async () => {
    await placeOrder({ ...customer, deliveryMethod: "stopdesk" }, [item(product("p1"))]);
    expect(tx.set.mock.calls[0][1].delivery).toBe(250);
    expect(tx.set.mock.calls[0][1].total).toBe(1750);
  });

  it("keeps one order line per option and decrements stock once by the summed quantity", async () => {
    tx.get.mockResolvedValue(snap({
      name: "Product p1", price: 1500, stock: 10,
      options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }, { name: "Silver", imageUrl: "https://example.test/silver.jpg" }],
    }));
    const p = product("p1");
    await placeOrder(customer, [item(p, 1, "Black"), item(p, 2, "Silver")]);
    const order = tx.set.mock.calls[0][1];
    expect(order.items).toEqual([
      { productId: "p1", name: "Product p1", price: 1500, qty: 1, option: "Black" },
      { productId: "p1", name: "Product p1", price: 1500, qty: 2, option: "Silver" },
    ]);
    expect(order.subtotal).toBe(4500);
    expect(tx.update).toHaveBeenCalledTimes(1);
    expect(tx.update.mock.calls[0][1]).toMatchObject({ stock: 7 });
    expect(tx.update.mock.calls[0][1].stockOrderId).toBe(tx.set.mock.calls[0][0].id);
  });

  it("rejects a missing or unavailable option when the product offers options", async () => {
    tx.get.mockResolvedValue(snap({
      name: "Product p1", price: 1500, stock: 10,
      options: [{ name: "Black", imageUrl: "https://example.test/black.jpg" }, { name: "Silver", imageUrl: "https://example.test/silver.jpg" }],
    }));
    const p = product("p1");
    await expect(placeOrder(customer, [item(p, 1)])).rejects.toThrow(/option/);
    await expect(placeOrder(customer, [item(p, 1, "Gold")])).rejects.toThrow(/option/);
    expect(tx.set).not.toHaveBeenCalled();
  });

  it("rejects an option when the stored product no longer offers options", async () => {
    await expect(placeOrder(customer, [item(product("p1"), 1, "Black")])).rejects.toThrow(/option/);
    expect(tx.set).not.toHaveBeenCalled();
  });

  it("rejects more than four order lines counting options", async () => {
    const cart = ["Black", "White", "Red", "Blue", "Green"].map(option => item(product("p1"), 1, option));
    await expect(placeOrder(customer, cart)).rejects.toThrow(/at most 4/);
    expect(tx.set).not.toHaveBeenCalled();
  });
});

describe("order reads and status updates", () => {
  it("getAllOrders sorts mixed Timestamp/number createdAt safely", async () => {
    getDocsMock.mockResolvedValue({ docs: [
      { id: "a", data: () => ({ createdAt: 10 }) },
      { id: "b", data: () => ({ createdAt: undefined }) },
      { id: "c", data: () => ({ createdAt: { toMillis: () => 99 } }) },
    ] });
    expect((await getAllOrders()).map(o => o.id)).toEqual(["c", "a", "b"]);
  });

  it("setOrderStatus writes status and updatedAt", async () => {
    await setOrderStatus("order-1", "shipped");
    const [ref, data] = vi.mocked(updateDoc).mock.calls[0];
    const patch = data as unknown as Record<string, unknown>;
    expect(ref).toMatchObject({ path: "orders/order-1" });
    expect(patch).toMatchObject({ status: "shipped" });
    expect(patch.updatedAt).toEqual({ __serverTimestamp: true });
  });

  it("deleteOrder deletes the order, restores stock and clears stockOrderId", async () => {
    tx.get.mockReset();
    tx.get.mockResolvedValueOnce(snap({
      items: [
        { productId: "p1", name: "Product p1", price: 1500, qty: 2 },
        { productId: "p1", name: "Product p1", price: 1500, qty: 1 },
      ],
    }));
    tx.get.mockResolvedValueOnce(snap({ name: "Product p1", price: 1500, stock: 5 }));
    await deleteOrder("order-1");
    expect(tx.delete).toHaveBeenCalledWith(expect.objectContaining({ path: "orders/order-1" }));
    expect(tx.update).toHaveBeenCalledWith(
      expect.objectContaining({ path: "products/p1" }),
      { stock: 8, stockOrderId: { __deleteField: true } },
    );
  });

  it("deleteOrder still deletes the order when a product no longer exists", async () => {
    tx.get.mockReset();
    tx.get.mockResolvedValueOnce(snap({ items: [{ productId: "gone", qty: 1 }] }));
    tx.get.mockResolvedValueOnce(snap(null));
    await deleteOrder("order-2");
    expect(tx.delete).toHaveBeenCalledWith(expect.objectContaining({ path: "orders/order-2" }));
    expect(tx.update).not.toHaveBeenCalled();
  });

  it("deleteOrder does nothing when the order no longer exists", async () => {
    tx.get.mockReset();
    tx.get.mockResolvedValueOnce(snap(null));
    await deleteOrder("missing");
    expect(tx.delete).not.toHaveBeenCalled();
  });

  it("subscribeAllOrders streams orders sorted newest first and returns unsubscribe", () => {
    const unsub = vi.fn();
    const onChange = vi.fn();
    const onError = vi.fn();
    onSnapshotMock.mockImplementation((_ref: unknown, next: (snap: unknown) => void, error: (err: unknown) => void) => {
      next({ docs: [
        { id: "old", data: () => ({ createdAt: 100, total: 1 }) },
        { id: "new", data: () => ({ createdAt: { toMillis: () => 500 }, total: 2 }) },
      ] });
      error(new Error("boom"));
      return unsub;
    });
    const result = subscribeAllOrders(onChange, onError);
    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ id: "new" }),
      expect.objectContaining({ id: "old" }),
    ]);
    expect(onError).toHaveBeenCalledWith(expect.any(Error));
    expect(result).toBe(unsub);
  });
});
