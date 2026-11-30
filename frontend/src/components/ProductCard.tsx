"use client";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/products";
import { productImageUrl } from "@/lib/productImages";
import { useCart } from "@/context/CartContext";

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  return (
    <article className="card">
      <div className="ph">
        {product.tag && <span className="tag">{product.tag}</span>}
        <img src={productImageUrl(product)} alt={product.name} loading="lazy" />
        <button className="add" type="button"
          aria-label={"Add " + product.name + " to cart"}
          disabled={product.stock <= 0}
          onClick={() => add(product)}>+</button>
      </div>
      <h3 className="serif">{product.name}</h3>
      <div className="price">{formatPrice(product.price)}{product.oldPrice ? <s>{formatPrice(product.oldPrice)}</s> : null}</div>
      {product.stock <= 0 ? <div className="error">Out of stock</div> : product.stock < 5 ? <div className="muted">Low stock</div> : null}
      <Link href={"/product/" + product.slug} className="muted" style={{fontSize:13}}>Details →</Link>
    </article>
  );
}
