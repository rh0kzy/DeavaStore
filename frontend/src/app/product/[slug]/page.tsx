"use client";
import { useEffect, useState } from "react";
import { getProductBySlug, formatPrice } from "@/lib/products";
import { useCart } from "@/context/CartContext";
import type { Product } from "@/lib/types";

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [slug, setSlug] = useState("");
  const { add } = useCart();
  useEffect(() => { params.then(p => setSlug(p.slug)); }, [params]);
  useEffect(() => { if (slug) getProductBySlug(slug).then(setProduct).catch(() => setProduct(null)); }, [slug]);
  if (!product) return <main className="wrap"><p className="muted">Loading…</p></main>;
  return (
    <main className="wrap panel" style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:26}}>
      <div>{product.imageUrls[0] ? <img src={product.imageUrls[0]} alt={product.name} style={{width:"100%",borderRadius:8}} /> : null}</div>
      <div>
        <h1 className="serif" style={{fontSize:44}}>{product.name}</h1>
        <div className="price" style={{fontSize:22}}>{formatPrice(product.price)}</div>
        <p className="muted" style={{marginTop:16}}>{product.description}</p>
        <ul className="muted" style={{padding:16}}>{product.specs.map(s => <li key={s}>{s}</li>)}</ul>
        <p className="muted">{product.stock} in stock</p>
        <button className="btn red" disabled={product.stock <= 0} onClick={() => add(product)}>Add to cart</button>
      </div>
    </main>
  );
}
