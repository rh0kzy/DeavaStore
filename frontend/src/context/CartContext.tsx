"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import type { CartItem, Product } from "@/lib/types";

type CartCtx = {
  items: CartItem[];
  add: (product: Product, qty?: number, color?: string) => void;
  setQty: (productId: string, qty: number, color?: string) => void;
  remove: (productId: string, color?: string) => void;
  clear: () => void;
  subtotal: number;
  count: number;
  toast: string;
};

const Ctx = createContext<CartCtx | null>(null);
const STORAGE_KEY = "deava-cart";

/**
 * Order totals for a cart. The delivery fee comes from the selected wilaya and
 * method (see lib/delivery); an empty cart never pays delivery.
 */
export function cartTotals(items: CartItem[], deliveryFee = 0) {
  const subtotal = items.reduce((s, i) => s + i.product.price * i.qty, 0);
  const delivery = items.length ? deliveryFee : 0;
  return { subtotal, delivery, total: subtotal + delivery };
}

function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartItem[];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(i =>
      i && i.product && typeof i.product.id === "string" &&
      Number.isFinite(i.qty) && i.qty > 0 &&
      (i.color === undefined || typeof i.color === "string"),
    );
  } catch {
    return [];
  }
}

function sameLine(item: CartItem, productId: string, color?: string): boolean {
  return item.product.id === productId && (item.color ?? "") === (color ?? "");
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Read first, then allow writes. This prevents an empty first render from
  // overwriting a cart saved by an earlier visit.
  useEffect(() => {
    setItems(readStoredCart());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Storage can be disabled; the cart still works for this session.
    }
  }, [items, hydrated]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const flash = useCallback((message: string) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2500);
  }, []);

  const value: CartCtx = {
    items,
    toast,
    add: (product, qty = 1, color) => setItems(prev => {
      const lineColor = color || undefined;
      const found = prev.find(i => sameLine(i, product.id, lineColor));
      const max = Number.isFinite(product.stock) ? product.stock : Infinity;
      if (found && found.qty >= max) return prev;
      flash("Added to your cart");
      return found
        ? prev.map(i => sameLine(i, product.id, lineColor)
          ? { ...i, product, qty: Math.min(i.qty + qty, max) }
          : i)
        : [...prev, {
          product,
          qty: Math.min(qty, max),
          ...(lineColor ? { color: lineColor } : {}),
        }];
    }),
    setQty: (productId, qty, color) => setItems(prev => prev.map(i => sameLine(i, productId, color) ? {
      ...i,
      qty: Math.max(0, Math.min(qty, Number.isFinite(i.product.stock) ? i.product.stock : qty)),
    } : i).filter(i => i.qty > 0)),
    remove: (productId, color) => setItems(prev => prev.filter(i => !sameLine(i, productId, color))),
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
