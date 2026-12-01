"use client";
import { useState } from "react";
import ProductGrid from "@/components/ProductGrid";
import { CATEGORIES } from "@/lib/categories";
import { useLanguage } from "@/context/LanguageContext";

export default function Shop() {
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const { t, tc } = useLanguage();
  return (
    <main className="wrap" style={{ paddingTop: 34 }}>
      <h1 className="serif">{t("shop.title")}</h1>
      <div className="toolbar">
        <div className="chips" id="categories" tabIndex={-1} role="group" aria-label={t("shop.filter")}>
          {["All", ...CATEGORIES].map(c => (
            <button key={c} className="chip" aria-pressed={cat === c} onClick={() => setCat(c)}>{c === "All" ? t("shop.all") : tc(c)}</button>
          ))}
        </div>
        <div className="shop-search">
          <span aria-hidden="true">⌕</span>
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={t("shop.search")} aria-label={t("shop.searchLabel")} />
        </div>
      </div>
      <ProductGrid category={cat} search={q} />
    </main>
  );
}
