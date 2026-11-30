"use client";
import { useEffect, useState } from "react";
import { getProducts } from "@/lib/products";
import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";

export default function ProductGrid({ category, search = "" }: { category?: string; search?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getProducts().then(setProducts).catch(() => setError("Catalogue unavailable. Try again later.")).finally(() => setLoading(false));
  }, []);

  const q = search.trim().toLowerCase();
  const visible = products.filter(p =>
    (!category || category === "All" || p.category === category) &&
    (!q || (p.name + p.category + p.description).toLowerCase().includes(q))
  );
  if (loading) return <p className="muted">Loading products…</p>;
  if (error) return <p className="error">{error}</p>;
  if (!visible.length) return <p className="muted center">Nothing matches that search.</p>;
  return <div className="grid">{visible.map(p => <ProductCard key={p.id} product={p} />)}</div>;
}
