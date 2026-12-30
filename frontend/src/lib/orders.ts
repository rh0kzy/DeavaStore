"use client";
import {
  collection,
  deleteField,
  doc,
  getDocs,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import { cartLineKey } from "./cart";
import { deliveryFeeFor } from "./delivery";
import type { CartItem, Order, OrderStatus, GuestCustomer } from "./types";

/** Option names stored on a product document (objects `{ name }`, legacy strings tolerated). */
function storedOptionNames(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(entry => {
      if (typeof entry === "string") return entry;
      if (entry && typeof entry === "object") return String((entry as { name?: unknown }).name ?? "");
      return "";
    })
    .filter(Boolean);
}

/** Sum quantities per product id so duplicated cart lines cannot double-count stock. */
function quantitiesByProduct(items: CartItem[]): Record<string, number> {
  const qtyById: Record<string, number> = Object.create(null);
  for (const item of items) {
    qtyById[item.product.id] = (qtyById[item.product.id] ?? 0) + item.qty;
  }
  return qtyById;
}

/** Pure stock validation shared by placeOrder and its unit tests. */
export function validateCartStock(items: CartItem[], stockById: Record<string, number>): string[] {
  const qtyById = quantitiesByProduct(items);
  const errors: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.product.id)) continue;
    seen.add(item.product.id);
    const qty = qtyById[item.product.id];
    if (!Number.isInteger(qty) || qty <= 0) {
      errors.push("Invalid quantity for " + item.product.name);
      continue;
    }
    const stock = stockById[item.product.id];
    if (typeof stock !== "number" || !Number.isFinite(stock) || stock < 0) {
      errors.push("Product no longer available: " + item.product.name);
    } else if (stock < qty) {
      errors.push("Not enough stock for " + item.product.name);
    }
  }
  return errors;
}

/** A Firestore Timestamp, a number or undefined — normalised to ms for sorting. */
function orderTime(value: unknown): number {
  if (typeof value === "number") return value;
  if (value && typeof value === "object" && "toMillis" in value &&
      typeof (value as { toMillis: unknown }).toMillis === "function") {
    return (value as { toMillis: () => number }).toMillis();
  }
  return 0;
}

/**
 * Place a guest order atomically.
 *
 * Prices, names and totals are RE-READ from Firestore inside the transaction:
 * the cart's prices are never trusted. The Firestore rules independently
 * re-derive the same values and reject any mismatch (see backend/firestore.rules).
 * The same transaction writes `stockOrderId` on every decremented product,
 * which is what lets the rules tie the stock decrease to this new order.
 */
export async function placeOrder(customer: GuestCustomer, items: CartItem[]): Promise<string> {
  if (!items.length) throw new Error("Your cart is empty.");
  // The Firestore rules validate at most 4 order lines (each option counts separately).
  if (new Set(items.map(item => cartLineKey(item))).size > 4) {
    throw new Error("An order can contain at most 4 items (each option choice counts as one). Please split it into two orders.");
  }
  const fee = deliveryFeeFor(customer.wilaya, customer.deliveryMethod);
  if (fee === null) throw new Error("Delivery is not available for " + customer.wilaya + ". Please choose another wilaya or delivery option.");

  const orderRef = doc(collection(db(), "orders"));
  await runTransaction(db(), async tx => {
    const productIds = [...new Set(items.map(item => item.product.id))];
    const productRefs = productIds.map(id => doc(db(), "products", id));
    const snapshots = await Promise.all(productRefs.map(ref => tx.get(ref)));

    const stored: Record<string, { name: string; price: number; stock: number; options: string[] }> = Object.create(null);
    snapshots.forEach((snap, i) => {
      if (snap.exists()) {
        const data = snap.data();
        stored[productIds[i]] = {
          name: String(data.name ?? ""),
          price: Number(data.price ?? 0),
          stock: Number(data.stock ?? 0),
          options: storedOptionNames(data.options),
        };
      }
    });

    const qtyById = quantitiesByProduct(items);
    const errors = validateCartStock(items, Object.fromEntries(
      Object.entries(stored).map(([id, p]) => [id, p.stock]),
    ));
    if (errors.length) throw new Error(errors.join(" "));

    // An option chosen in the cart must still be offered by the stored product.
    for (const item of items) {
      const product = stored[item.product.id];
      if (!product) continue; // already reported by validateCartStock
      if (product.options.length > 0) {
        if (!item.option || !product.options.includes(item.option)) {
          throw new Error("Please choose an available option for " + product.name + ".");
        }
      } else if (item.option) {
        throw new Error("The option " + item.option + " is no longer available for " + product.name + ".");
      }
    }

    // Authoritative order lines: names/prices come from Firestore, quantities
    // are aggregated per product and option so duplicate cart lines cannot double-count.
    const lineMap = new Map<string, { productId: string; option?: string; qty: number }>();
    for (const item of items) {
      const key = cartLineKey(item);
      const existing = lineMap.get(key);
      if (existing) existing.qty += item.qty;
      else {
        lineMap.set(key, {
          productId: item.product.id,
          ...(item.option ? { option: item.option } : {}),
          qty: item.qty,
        });
      }
    }
    const orderItems = [...lineMap.values()].map(line => ({
      productId: line.productId,
      name: stored[line.productId].name,
      price: stored[line.productId].price,
      qty: line.qty,
      ...(line.option ? { option: line.option } : {}),
    }));
    const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.qty, 0);
    const total = subtotal + fee;

    const orderData: Record<string, unknown> = {
      customerId: "guest",
      customer: { name: customer.name, phone: customer.phone },
      items: orderItems,
      subtotal, delivery: fee, total,
      status: "pending",
      wilaya: customer.wilaya,
      address: customer.address,
      deliveryMethod: customer.deliveryMethod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    tx.set(orderRef, orderData);

    productIds.forEach((id, i) => {
      tx.update(productRefs[i], {
        stock: stored[id].stock - qtyById[id],
        stockOrderId: orderRef.id,
      });
    });
  });
  return orderRef.id;
}

export async function getAllOrders(): Promise<Order[]> {
  const snap = await getDocs(collection(db(), "orders"));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() } as Order))
    .sort((a, b) => orderTime(b.createdAt) - orderTime(a.createdAt));
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await updateDoc(doc(db(), "orders", id), { status, updatedAt: serverTimestamp() });
}

/**
 * Admin-only: permanently delete an order and restore the ordered quantities
 * to the stock of each product (clearing the old stockOrderId marker).
 */
export async function deleteOrder(id: string): Promise<void> {
  await runTransaction(db(), async tx => {
    const orderRef = doc(db(), "orders", id);
    const snap = await tx.get(orderRef);
    if (!snap.exists()) return;
    const data = snap.data() as { items?: { productId?: unknown; qty?: unknown }[] } | undefined;

    const qtyById: Record<string, number> = Object.create(null);
    for (const item of data?.items ?? []) {
      if (!item || typeof item.productId !== "string") continue;
      const qty = Number(item.qty);
      if (!Number.isFinite(qty) || qty <= 0) continue;
      qtyById[item.productId] = (qtyById[item.productId] ?? 0) + qty;
    }
    const productIds = Object.keys(qtyById);
    const productRefs = productIds.map(productId => doc(db(), "products", productId));
    // Read every product before any write, as transactions require.
    const productSnaps = await Promise.all(productRefs.map(ref => tx.get(ref)));

    tx.delete(orderRef);
    productSnaps.forEach((productSnap, index) => {
      if (!productSnap.exists()) return;
      const current = Number(productSnap.data()?.stock ?? 0);
      const stock = (Number.isFinite(current) ? current : 0) + qtyById[productIds[index]];
      tx.update(productRefs[index], { stock, stockOrderId: deleteField() });
    });
  });
}

/** Live admin listing of orders, sorted newest first. */
export function subscribeAllOrders(
  onChange: (orders: Order[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db(), "orders"), snap => {
    onChange(snap.docs
      .map(d => ({ id: d.id, ...d.data() } as Order))
      .sort((a, b) => orderTime(b.createdAt) - orderTime(a.createdAt)));
  }, error => onError?.(error as Error));
}
