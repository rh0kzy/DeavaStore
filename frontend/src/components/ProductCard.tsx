"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/products";
import { productImageUrl } from "@/lib/productImages";
import { stockLevel } from "@/lib/stock";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const { t, tc, tp } = useLanguage();
  const router = useRouter();
  const p = tp(product);
  const outOfStock = stockLevel(p.stock) === "out";
  const hasOptions = Boolean(p.options?.length);
  return (
    <article className="card">
      <div className="ph">
        <Link href={"/product/" + p.slug} className="ph-link" aria-label={t("product.view", { name: p.name })}>
          <Image src={productImageUrl(p)} alt={p.name} fill sizes="(max-width: 720px) 50vw, 230px" loading="lazy" />
        </Link>
        {p.tag && <span className="tag">{p.tag}</span>}
        <button className="add" type="button"
          aria-label={hasOptions ? t("product.chooseOptionLabel", { name: p.name }) : t("cart.addLabel", { name: p.name })}
          disabled={outOfStock}
          onClick={() => { if (hasOptions) router.push("/product/" + p.slug); else add(p); }}>+</button>
      </div>
      <h3 className="serif">{p.name}</h3>
      <div className="price">{formatPrice(p.price)}{p.oldPrice ? <s>{formatPrice(p.oldPrice)}</s> : null}</div>
      {hasOptions && (
        <div className="card-options">
          {p.options!.map(option => (
            <span key={option.name} className="card-option" title={option.name}>
              <Image src={option.imageUrl} alt="" width={20} height={20} sizes="20px" />
            </span>
          ))}
        </div>
      )}
      {outOfStock ? <div className="error">{t("product.outOfStock")}</div> : null}
      <span className="muted" style={{ fontSize: 13 }}>{tc(p.category)}</span>
      <Link href={"/product/" + p.slug} className="muted" style={{ fontSize: 13 }}>{t("product.details")}</Link>
    </article>
  );
}
