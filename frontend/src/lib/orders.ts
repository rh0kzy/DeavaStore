"use client";
import { collection, doc, getDocs, query, runTransaction, serverTimestamp, where, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import { deliveryFeeFor } from "./delivery";
import type { CartItem, Order, OrderStatus, GuestCustomer } from "./types";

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
export async function placeOrder(customer: GuestCustomer, items: CartItem[], uid?: string): Promise<string> {
  if (!items.length) throw new Error("Your cart is empty.");
  // The Firestore rules validate at most 4 distinct product lines per order.
  if (new Set(items.map(item => item.product.id)).size > 4) {
    throw new Error("An order can contain at most 4 different products. Please split it into two orders.");
  }
  const fee = deliveryFeeFor(customer.wilaya, customer.deliveryMethod);
  if (fee === null) throw new Error("Delivery is not available for " + customer.wilaya + ". Please choose another wilaya or delivery option.");

  const orderRef = doc(collection(db(), "orders"));
  await runTransaction(db(), async tx => {
    const productIds = [...new Set(items.map(item => item.product.id))];
    const productRefs = productIds.map(id => doc(db(), "products", id));
    const snapshots = await Promise.all(productRefs.map(ref => tx.get(ref)));

    const stored: Record<string, { name: string; price: number; stock: number }> = Object.create(null);
    snapshots.forEach((snap, i) => {
      if (snap.exists()) {
        const data = snap.data();
        stored[productIds[i]] = {
          name: String(data.name ?? ""),
          price: Number(data.price ?? 0),
          stock: Number(data.stock ?? 0),
        };
      }
    });

    const qtyById = quantitiesByProduct(items);
    const errors = validateCartStock(items, Object.fromEntries(
      Object.entries(stored).map(([id, p]) => [id, p.stock]),
    ));
    if (errors.length) throw new Error(errors.join(" "));

    // Authoritative order lines: names/prices come from Firestore, quantities
    // are aggregated so duplicate cart lines cannot double-count.
    const orderItems = productIds.map(id => ({
      productId: id,
      name: stored[id].name,
      price: stored[id].price,
      qty: qtyById[id],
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
    if (uid) orderData.userId = uid;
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

/**
 * Returns orders for a signed-in user's uid.
 *
 * NOTE: guest orders carry customerId: 'guest' and the deployed Firestore
 * rules allow order reads to admins only, so this function is inoperative for
 * guest customers (and intentionally kept for API compatibility). Guest
 * confirmation is shown in the checkout UI; order history is an admin feature.
 */
export async function getMyOrders(uid: string): Promise<Order[]> {
  const snap = await getDocs(query(collection(db(), "orders"), where("userId", "==", uid)));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() } as Order))
    .sort((a, b) => orderTime(b.createdAt) - orderTime(a.createdAt));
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
