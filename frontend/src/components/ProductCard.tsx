"use client";
import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/products";
import { productImageUrl } from "@/lib/productImages";
import { stockLabel, stockLevel } from "@/lib/stock";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const { t, tc, tp } = useLanguage();
  const p = tp(product);
  const level = stockLevel(p.stock);
  return (
    <article className="card">
      <div className="ph">
        <Link href={"/product/" + p.slug} className="ph-link" aria-label={t("product.view", { name: p.name })}>
          <Image src={productImageUrl(p)} alt={p.name} fill sizes="(max-width: 720px) 50vw, 230px" loading="lazy" />
        </Link>
        {p.tag && <span className="tag">{p.tag}</span>}
        <button className="add" type="button"
          aria-label={t("cart.addLabel", { name: p.name })}
          disabled={p.stock <= 0}
          onClick={() => add(p)}>+</button>
      </div>
      <h3 className="serif">{p.name}</h3>
      <div className="price">{formatPrice(p.price)}{p.oldPrice ? <s>{formatPrice(p.oldPrice)}</s> : null}</div>
      {level !== "in" ? (
        <div className={level === "out" ? "error" : "muted"}>{stockLabel(p.stock)}</div>
      ) : null}
      <span className="muted" style={{ fontSize: 13 }}>{tc(p.category)}</span>
      <Link href={"/product/" + p.slug} className="muted" style={{ fontSize: 13 }}>{t("product.details")}</Link>
    </article>
  );
}
