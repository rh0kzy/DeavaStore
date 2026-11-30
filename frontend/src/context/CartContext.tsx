"use client";
import { createContext, useContext, useEffect, useState } from "react";
import type { CartItem, Product } from "@/lib/types";

type CartCtx = {
  items: CartItem[];
  add: (product: Product, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  subtotal: number;
  count: number;
};

const Ctx = createContext<CartCtx | null>(null);

/**
 * Order totals for a cart. The delivery fee comes from the selected wilaya and
 * method (see lib/delivery); an empty cart never pays delivery.
 */
export function cartTotals(items: CartItem[], deliveryFee = 0) {
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);
  const delivery = items.length ? deliveryFee : 0;
  return { subtotal, delivery, total: subtotal + delivery };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("deava-cart");
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch { /* ignore corrupt cart */ }
  }, []);
  useEffect(() => { localStorage.setItem("deava-cart", JSON.stringify(items)); }, [items]);

  const value: CartCtx = {
    items,
    add: (product, qty = 1) => setItems(prev => {
      const found = prev.find(i => i.product.id === product.id);
      return found
        ? prev.map(i => i.product.id === product.id ? { ...i, qty: i.qty + qty } : i)
        : [...prev, { product, qty }];
    }),
    setQty: (productId, qty) => setItems(prev => prev.map(i => i.product.id === productId ? { ...i, qty } : i).filter(i => i.qty > 0)),
    remove: (productId) => setItems(prev => prev.filter(i => i.product.id !== productId)),
    clear: () => setItems([]),
    subtotal: cartTotals(items).subtotal,
    count: items.reduce((s, i) => s + i.qty, 0),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
