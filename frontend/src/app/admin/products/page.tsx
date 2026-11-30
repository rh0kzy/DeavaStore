"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";
import { getProducts, formatPrice } from "@/lib/products";
import type { Product } from "@/lib/types";

export default function AdminProducts() {
  const { user, loading } = useAuth();
  const [allowed, setAllowed] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  useEffect(() => { if (user) isAdmin(user.uid).then(a => { setAllowed(a); if (a) getProducts().then(setProducts); }); }, [user]);
  if (loading) return <main className="wrap"><p className="muted">Loading…</p></main>;
  if (!allowed) return <main className="wrap panel center"><p className="muted">Access denied.</p></main>;
  return <main className="wrap"><h1 className="serif" style={{fontSize:44}}>Products</h1>
    <p className="muted">Manage products and stock in the Firebase console (Firestore → products) until the inline editor is added.</p>
    {products.map(p => <div className="panel" key={p.id}>
      <div className="row"><span><strong>{p.name}</strong></span><span>{formatPrice(p.price)}</span></div>
      <div className="row"><span>Stock: {p.stock}</span><span>{p.category}</span></div>
    </div>)}
  </main>;
}
