"use client";
import { useCallback, useEffect, useState } from "react";
import { getProducts } from "@/lib/products";
import { useLanguage } from "@/context/LanguageContext";
import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";
import { CatalogEmpty, CatalogError, CatalogLoading, CatalogShell } from "./CatalogStates";

export default function ProductGrid({ category, search = "" }: { category?: string; search?: string }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { t, tp } = useLanguage();

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    getProducts()
      .then(setProducts)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load, attempt]);

  const q = search.trim().toLowerCase();
  const visible = products.filter(p => {
    if (category && category !== "All" && p.category !== category) return false;
    if (!q) return true;
    const localized = tp(p);
    return (localized.name + p.category + localized.description + p.slug).toLowerCase().includes(q);
  });
  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError retry={() => setAttempt(n => n + 1)} />;
  if (!visible.length) return <CatalogEmpty message={t("cart.emptySearch")} />;
  return <CatalogShell>{visible.map(p => <ProductCard key={p.id} product={p} />)}</CatalogShell>;
}
