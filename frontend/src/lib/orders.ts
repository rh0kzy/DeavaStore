"use client";
import { collection, doc, getDocs, query, runTransaction, serverTimestamp, where, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import { cartTotals } from "@/context/CartContext";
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

export async function placeOrder(customer: GuestCustomer, items: CartItem[]): Promise<string> {
  if (!items.length) throw new Error("Your cart is empty.");
  const fee = deliveryFeeFor(customer.wilaya, customer.deliveryMethod);
  if (fee === null) throw new Error("Delivery is not available for " + customer.wilaya + ". Please choose another wilaya or delivery option.");
  const { subtotal, delivery, total } = cartTotals(items, fee);
  const orderRef = doc(collection(db(), "orders"));
  await runTransaction(db(), async tx => {
    const productIds = [...new Set(items.map(item => item.product.id))];
    const products = await Promise.all(productIds.map(id => tx.get(doc(db(), "products", id))));
    const stockById: Record<string, number> = Object.create(null);
    products.forEach((snap, i) => {
      if (snap.exists()) stockById[productIds[i]] = Number(snap.data()?.stock ?? 0);
    });
    const errors = validateCartStock(items, stockById);
    if (errors.length) throw new Error(errors.join(" "));

    tx.set(orderRef, {
      customerId: "guest",
      customer: { name: customer.name, phone: customer.phone },
      items: items.map(i => ({ productId: i.product.id, name: i.product.name, price: i.product.price, qty: i.qty })),
      subtotal, delivery, total,
      status: "pending",
      wilaya: customer.wilaya,
      address: customer.address,
      deliveryMethod: customer.deliveryMethod,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const qtyById = quantitiesByProduct(items);
    productIds.forEach(id => {
      tx.update(doc(db(), "products", id), { stock: stockById[id] - qtyById[id] });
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
