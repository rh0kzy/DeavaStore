"use client";
import { useCallback, useEffect, useState } from "react";
import { getProducts } from "@/lib/products";
import { pickCategoryMix } from "@/lib/featured";
import { useLanguage } from "@/context/LanguageContext";
import type { Product } from "@/lib/types";
import ProductCard from "./ProductCard";
import { CatalogEmpty, CatalogError, CatalogLoading, CatalogShell } from "./CatalogStates";

export default function FeaturedProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { t } = useLanguage();

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    getProducts()
      .then(setProducts)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load, attempt]);

  if (loading) return <CatalogLoading />;
  if (error) return <CatalogError retry={() => setAttempt(n => n + 1)} />;
  const visible = pickCategoryMix(products);
  if (!visible.length) return <CatalogEmpty message={t("cart.noProducts")} />;
  return <CatalogShell>{visible.map(p => <ProductCard key={p.id} product={p} />)}</CatalogShell>;
}
