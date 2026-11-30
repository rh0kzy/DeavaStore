"use client";
import { collection, doc, getDocs, query, runTransaction, serverTimestamp, where, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import { cartTotals } from "@/context/CartContext";
import type { CartItem, Order, OrderStatus, UserProfile } from "./types";

/** Pure stock validation shared by placeOrder and its unit tests. */
export function validateCartStock(items: CartItem[], stockById: Record<string, number>): string[] {
  const errors: string[] = [];
  for (const item of items) {
    const stock = stockById[item.product.id];
    if (typeof stock !== "number" || !Number.isFinite(stock) || stock < 0) {
      errors.push("Product no longer available: " + item.product.name);
    } else if (stock < item.qty) {
      errors.push("Not enough stock for " + item.product.name);
    }
  }
  return errors;
}

export async function placeOrder(profile: UserProfile, items: CartItem[]): Promise<string> {
  if (!items.length) throw new Error("Your cart is empty.");
  const { subtotal, delivery, total } = cartTotals(items);
  const orderRef = doc(collection(db(), "orders"));
  await runTransaction(db(), async tx => {
    const products = await Promise.all(items.map(item => tx.get(doc(db(), "products", item.product.id))));
    const stockById: Record<string, number> = {};
    items.forEach((item, i) => {
      const snap = products[i];
      // A missing product leaves its stock undefined; validateCartStock reports it.
      if (snap.exists()) stockById[item.product.id] = Number(snap.data()?.stock ?? 0);
    });
    const errors = validateCartStock(items, stockById);
    if (errors.length) throw new Error(errors.join(" "));

    tx.set(orderRef, {
      customerId: profile.uid,
      customer: { name: profile.name, phone: profile.phone },
      items: items.map(i => ({ productId: i.product.id, name: i.product.name, price: i.product.price, qty: i.qty })),
      subtotal, delivery, total,
      status: "pending",
      wilaya: profile.wilaya,
      address: profile.address,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    items.forEach(item => {
      tx.update(doc(db(), "products", item.product.id), { stock: stockById[item.product.id] - item.qty });
    });
  });
  return orderRef.id;
}

export async function getMyOrders(uid: string): Promise<Order[]> {
  const snap = await getDocs(query(collection(db(), "orders"), where("customerId", "==", uid)));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Order)).sort((a, b) => b.createdAt - a.createdAt);
}

export async function getAllOrders(): Promise<Order[]> {
  const snap = await getDocs(collection(db(), "orders"));
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Order)).sort((a, b) => b.createdAt - a.createdAt);
}

export async function setOrderStatus(id: string, status: OrderStatus): Promise<void> {
  await updateDoc(doc(db(), "orders", id), { status, updatedAt: serverTimestamp() });
}
