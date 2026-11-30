"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getProductBySlug, formatPrice } from "@/lib/products";
import { productImageUrl } from "@/lib/productImages";
import { useCart } from "@/context/CartContext";
import { stockLabel, stockLevel } from "@/lib/stock";
import type { Product } from "@/lib/types";

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [slug, setSlug] = useState("");
  const { add } = useCart();
  const router = useRouter();
  useEffect(() => { params.then(p => setSlug(p.slug)); }, [params]);
  useEffect(() => { if (slug) getProductBySlug(slug).then(setProduct).catch(() => setProduct(null)); }, [slug]);
  if (!product) return <main className="wrap"><p className="muted">Loading…</p></main>;
  return (
    <main className="wrap panel product-detail">
      <div><img className="product-photo" src={productImageUrl(product)} alt={product.name} /></div>
      <div>
        <h1 className="serif" style={{fontSize:44}}>{product.name}</h1>
        <div className="price" style={{fontSize:22}}>{formatPrice(product.price)}</div>
        <p className="muted" style={{marginTop:16}}>{product.description}</p>
        <ul className="muted" style={{padding:16}}>{product.specs.map(s => <li key={s}>{s}</li>)}</ul>
        <p className={"stock-line stock-" + stockLevel(product.stock)}>{stockLabel(product.stock)}{stockLevel(product.stock) === "low" ? " — only " + product.stock + " left" : ""}</p>
        <div className="product-actions">
          <button className="btn ghost" disabled={product.stock <= 0} onClick={() => add(product)}>Add to cart</button>
          <button className="btn red" disabled={product.stock <= 0} onClick={() => { add(product); router.push("/checkout"); }}>Buy now</button>
        </div>
      </div>
    </main>
  );
}
