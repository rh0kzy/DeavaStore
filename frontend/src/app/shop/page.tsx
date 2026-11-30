"use client";
import { useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import { CATEGORIES } from "@/lib/categories";

export default function Shop() {
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  return (
    <main className="wrap" style={{paddingTop:34}}>
      <h1 className="serif">The collection</h1>
      <div className="toolbar">
        <div className="chips" id="categories" tabIndex={-1} role="group" aria-label="Filter by category">
          {["All", ...CATEGORIES].map(c => <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        <div className="shop-search">
          <span aria-hidden="true">⌕</span>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search jewelry, bags, belts" aria-label="Search products" />
        </div>
      </div>
      <ProductGrid category={cat} search={q} />
    </main>
  );
}
