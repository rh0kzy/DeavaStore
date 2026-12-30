"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getProductBySlug, formatPrice } from "@/lib/products";
import { productImageUrl } from "@/lib/productImages";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { stockLevel } from "@/lib/stock";
import { colorLabel } from "@/lib/colors";
import type { Product } from "@/lib/types";

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [slug, setSlug] = useState("");
  const [failed, setFailed] = useState(false);
  const [selectedColor, setSelectedColor] = useState<string | undefined>(undefined);
  const { add } = useCart();
  const { t, tc, tp, lang } = useLanguage();
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    params.then(p => { if (!cancelled) setSlug(p.slug); }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [params]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    getProductBySlug(slug)
      .then(p => { if (!cancelled) { setProduct(p); setSelectedColor(undefined); setFailed(false); } })
      .catch(() => { if (!cancelled) { setProduct(null); setFailed(true); } });
    return () => { cancelled = true; };
  }, [slug]);

  if (failed) return (
    <main className="wrap admin-gate">
      <div className="admin-state">
        <h1 className="serif" style={{ fontSize: 34 }}>{t("product.error")}</h1>
        <p className="muted">{t("cart.error")}</p>
        <Link className="btn red" href="/shop" style={{ marginTop: 16 }}>{t("product.back")}</Link>
      </div>
    </main>
  );
  if (slug && !product) return (
    <main className="wrap admin-gate">
      <div className="admin-state">
        <h1 className="serif" style={{ fontSize: 34 }}>{t("product.notFound")}</h1>
        <p className="muted">{t("product.notFoundText")}</p>
        <Link className="btn red" href="/shop" style={{ marginTop: 16 }}>{t("product.back")}</Link>
      </div>
    </main>
  );
  if (!product) return <main className="wrap"><p className="muted">{t("product.loading")}</p></main>;

  const p = tp(product);
  const outOfStock = stockLevel(p.stock) === "out";
  const hasColors = Boolean(p.colors?.length);
  const canBuy = !outOfStock && (!hasColors || Boolean(selectedColor));
  const addSelected = () => { if (selectedColor) add(p, 1, selectedColor); else add(p); };
  return (
    <main className="wrap panel product-detail">
      <div className="product-photo-wrap">
        <Image className="product-photo" src={productImageUrl(p)} alt={t("product.alt", { name: p.name })} width={600} height={600} sizes="(max-width: 720px) 100vw, 50vw" priority />
      </div>
      <div>
        <h1 className="serif" style={{ fontSize: 44 }}>{p.name}</h1>
        <p className="muted" style={{ fontSize: 13 }}>{tc(p.category)}</p>
        <div className="price" style={{ fontSize: 22 }}>{formatPrice(p.price)}</div>
        <p className="muted" style={{ marginTop: 16 }}>{p.description}</p>
        <ul className="muted" style={{ padding: 16 }}>{p.specs.map((s, i) => <li key={i}>{s}</li>)}</ul>
        {hasColors && (
          <fieldset className="color-picker">
            <legend>{t("product.color")}</legend>
            <div className="color-options">
              {p.colors!.map(c => (
                <button key={c.name} type="button"
                  className={"color-option" + (selectedColor === c.name ? " selected" : "")}
                  aria-pressed={selectedColor === c.name}
                  onClick={() => setSelectedColor(c.name)}>
                  <span className="color-swatch" style={c.hex ? { background: c.hex } : undefined} aria-hidden="true" />
                  {colorLabel(lang, c.name)}
                </button>
              ))}
            </div>
            {!selectedColor && <p className="muted color-hint">{t("product.chooseColor")}</p>}
          </fieldset>
        )}
        {outOfStock && <p className="stock-line stock-out">{t("product.outOfStock")}</p>}
        <div className="product-actions">
          <button className="btn ghost" disabled={!canBuy} onClick={addSelected}>{t("product.add")}</button>
          <button className="btn red" disabled={!canBuy} onClick={() => { addSelected(); router.push("/checkout"); }}>{t("product.buyNow")}</button>
        </div>
      </div>
    </main>
  );
}
