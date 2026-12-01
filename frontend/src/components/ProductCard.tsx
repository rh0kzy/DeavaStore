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
  const { t } = useLanguage();
  const level = stockLevel(product.stock);
  return (
    <article className="card">
      <div className="ph">
        {product.tag && <span className="tag">{product.tag}</span>}
        <Image src={productImageUrl(product)} alt={product.name} fill sizes="(max-width: 720px) 50vw, 230px" loading="lazy" />
        <button className="add" type="button"
          aria-label={"Add " + product.name + " to cart"}
          disabled={product.stock <= 0}
          onClick={() => add(product)}>+</button>
      </div>
      <h3 className="serif">{product.name}</h3>
      <div className="price">{formatPrice(product.price)}{product.oldPrice ? <s>{formatPrice(product.oldPrice)}</s> : null}</div>
      {level !== "in" ? (
        <div className={level === "out" ? "error" : "muted"}>{stockLabel(product.stock)}</div>
      ) : null}
      <Link href={"/product/" + product.slug} className="muted" style={{ fontSize: 13 }}>{t("product.details")}</Link>
    </article>
  );
}
