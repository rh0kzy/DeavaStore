"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getProductBySlug, formatPrice } from "@/lib/products";
import { productImageUrls } from "@/lib/productImages";
import { useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { stockLevel } from "@/lib/stock";
import type { Product } from "@/lib/types";

export default function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [slug, setSlug] = useState("");
  const [failed, setFailed] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | undefined>(undefined);
  const [selectedImage, setSelectedImage] = useState("");
  const { add } = useCart();
  const { t, tc, tp } = useLanguage();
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
      .then(p => {
        if (!cancelled) {
          setProduct(p);
          setSelectedOption(undefined);
          setSelectedImage(p ? productImageUrls(p)[0] : "");
          setFailed(false);
        }
      })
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
  const hasOptions = Boolean(p.options?.length);
  const canBuy = !outOfStock && (!hasOptions || Boolean(selectedOption));
  const images = productImageUrls(p);
  const mainImage = selectedImage || images[0];
  const addSelected = () => { if (selectedOption) add(p, 1, selectedOption); else add(p); };
  return (
    <main className="wrap panel product-detail">
      <div className="product-photo-wrap">
        <Image className="product-photo" src={mainImage} alt={t("product.alt", { name: p.name })} width={600} height={600} sizes="(max-width: 720px) 100vw, 50vw" priority />
        {images.length > 1 && (
          <div className="product-thumbs" role="group" aria-label={t("product.galleryLabel")}>
            {images.map((url, index) => (
              <button key={`${url}-${index}`} type="button"
                className={"product-thumb" + (mainImage === url ? " selected" : "")}
                aria-label={t("product.viewPhoto", { index: index + 1, name: p.name })}
                aria-pressed={mainImage === url}
                onClick={() => setSelectedImage(url)}>
                <Image src={url} alt="" width={72} height={72} sizes="72px" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div>
        <h1 className="serif" style={{ fontSize: 44 }}>{p.name}</h1>
        <p className="muted" style={{ fontSize: 13 }}>{tc(p.category)}</p>
        <div className="price" style={{ fontSize: 22 }}>{formatPrice(p.price)}</div>
        <p className="muted" style={{ marginTop: 16 }}>{p.description}</p>
        <ul className="muted" style={{ padding: 16 }}>{p.specs.map((s, i) => <li key={i}>{s}</li>)}</ul>
        {hasOptions && (
          <fieldset className="option-picker">
            <legend>{t("product.optionsLabel")}</legend>
            <div className="option-options">
              {p.options!.map(option => (
                <button key={option.name} type="button"
                  className={"option-option" + (selectedOption === option.name ? " selected" : "")}
                  aria-pressed={selectedOption === option.name}
                  onClick={() => { setSelectedOption(option.name); if (option.imageUrl) setSelectedImage(option.imageUrl); }}>
                  <Image className="option-thumb" src={option.imageUrl} alt="" width={44} height={44} sizes="44px" />
                  <span>{option.name}</span>
                </button>
              ))}
            </div>
            {!selectedOption && <p className="muted option-hint">{t("product.chooseOption")}</p>}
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
