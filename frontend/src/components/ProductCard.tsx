"use client";
import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatPrice } from "@/lib/products";
import { useCart } from "@/context/CartContext";

export default function ProductCard({ product }: { product: Product }) {
  const { add } = useCart();
  const img = product.imageUrls[0];
  return (
    <article className="card">
      <div className="ph" style={{position:"relative"}}>
        {product.tag && <span className="tag">{product.tag}</span>}
        {img ? <img src={img} alt={product.name} loading="lazy" /> : <span className="muted">No photo yet</span>}
        <button style={{position:"absolute",right:10,bottom:10,background:"var(--bone)",color:"#150f14",width:38,height:38,borderRadius:"50%"}}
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
