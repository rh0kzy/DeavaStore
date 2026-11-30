"use client";
import { useEffect, useState } from "react";
import { getProducts } from "@/lib/products";
import { pickCategoryMix } from "@/lib/featured";
import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getProducts().then(setProducts).catch(() => setError("Catalogue unavailable. Try again later.")).finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">Loading products…</p>;
  if (error) return <p className="error">{error}</p>;
  const visible = pickCategoryMix(products);
  if (!visible.length) return <p className="muted center">No products available right now.</p>;
  return <div className="grid">{visible.map(p => <ProductCard key={p.id} product={p} />)}</div>;
}
