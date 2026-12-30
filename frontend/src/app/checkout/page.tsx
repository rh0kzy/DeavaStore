"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cartTotals, useCart } from "@/context/CartContext";
import { cartLineKey } from "@/lib/cart";
import type { CartItem } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { placeOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import { productImageUrl } from "@/lib/productImages";
import { DELIVERY_METHODS, WILAYAS, deliveryFee, getWilaya, isWilayaServed } from "@/lib/delivery";
import type { DeliveryMethod } from "@/lib/delivery";

const DEFAULT_WILAYA = WILAYAS.find(w => w.name === "Alger")?.name ?? WILAYAS[0].name;

export default function Checkout() {
  const { items, subtotal, clear, setQty, remove } = useCart();
  const { user, profile } = useAuth();
  const { t, tp } = useLanguage();
  const [name, setName] = useState(profile?.name ?? ""); const [phone, setPhone] = useState(profile?.phone ?? "");
  const [wilaya, setWilaya] = useState(profile?.wilaya || DEFAULT_WILAYA); const [address, setAddress] = useState(profile?.address ?? "");

  useEffect(() => {
    if (!profile) return;
    if (!name && profile.name) setName(profile.name);
    if (!phone && profile.phone) setPhone(profile.phone);
    if (profile.wilaya && wilaya === DEFAULT_WILAYA) setWilaya(profile.wilaya);
    if (!address && profile.address) setAddress(profile.address);
  }, [profile]);
  const [method, setMethod] = useState<DeliveryMethod>("domicile");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  const selected = getWilaya(wilaya);
  const fee = deliveryFee(selected, method);
  const unavailable = fee === null;
  const served = isWilayaServed(selected);
  const { delivery, total } = cartTotals(items, fee ?? 0);

  if (done) return (
    <main className="wrap panel center">
      <h1 className="script" style={{ fontSize: 48 }}>{t("checkout.thanks")}</h1>
      <p className="muted">{t("checkout.received")}</p>
      <p className="muted">{t("checkout.support")}</p>
      <p className="order-number">{t("checkout.number")}: <strong>#{done.slice(0, 8)}</strong></p>
      <Link className="btn" href="/shop" style={{ marginTop: 16 }}>{t("checkout.keep")}</Link>
    </main>
  );

  return (
    <main className="wrap"><h1 className="serif" style={{ fontSize: 40 }}>{t("checkout.title")}</h1>
      <form className="panel" onSubmit={async e => {
        e.preventDefault(); setError("");
        const needed = new Map<string, { product: CartItem["product"]; qty: number }>();
        for (const i of items) {
          const entry = needed.get(i.product.id);
          if (entry) entry.qty += i.qty;
          else needed.set(i.product.id, { product: i.product, qty: i.qty });
        }
        const shortStock = [...needed.values()].find(entry => entry.product.stock < entry.qty);
        if (shortStock) {
          setError(t("checkout.stockError", { name: tp(shortStock.product).name }));
          return;
        }
        setBusy(true);
        try {
          const id = await placeOrder({ name, phone, wilaya, address, deliveryMethod: method }, items, user?.uid);
          clear(); setDone(id);
        } catch (err) { setError(err instanceof Error ? err.message : t("checkout.failed")); }
        finally { setBusy(false); }
      }}>
        {!user && <p className="muted" style={{ marginBottom: 14 }}>{t("checkout.noAccount")}</p>}
        <label htmlFor="name">{t("checkout.name")}</label><input id="name" required autoComplete="name" value={name} onChange={e => setName(e.target.value)} />
        <label htmlFor="phone">{t("checkout.phone")}</label>
        <input id="phone" type="tel" required pattern="0[5-7][0-9]{8}" placeholder="0X XX XX XX XX" aria-describedby="phone-help" value={phone} onChange={e => setPhone(e.target.value)} />
        <p id="phone-help" className="muted" style={{ fontSize: 12, marginTop: 4 }}>{t("checkout.phoneHelp")}</p>
        <label htmlFor="wilaya">{t("checkout.wilaya")}</label>
        <select id="wilaya" value={wilaya} onChange={e => {
          const nextName = e.target.value;
          const next = getWilaya(nextName);
          setWilaya(nextName);
          if (deliveryFee(next, method) === null) {
            const fallback: DeliveryMethod = method === "domicile" ? "stopdesk" : "domicile";
            if (deliveryFee(next, fallback) !== null) setMethod(fallback);
          }
        }}>
          {WILAYAS.map(w => <option key={w.code} value={w.name}>{String(w.code).padStart(2, "0")} — {w.name}</option>)}
        </select>

        <fieldset className="delivery-methods">
          <legend>{t("checkout.delivery")}</legend>
          {DELIVERY_METHODS.map(m => {
            const price = selected ? selected[m.value] : null;
            const active = method === m.value;
            return (
              <label key={m.value} className={"delivery-option" + (active ? " selected" : "") + (price === null ? " disabled" : "")}>
                <input type="radio" name="deliveryMethod" value={m.value} checked={active} disabled={price === null}
                  onChange={() => setMethod(m.value)} />
                <span className="delivery-option-body">
                  <span className="delivery-option-title">{m.value === "domicile" ? t("checkout.homeDelivery") : t("checkout.stopdeskPickup")}</span>
                  <span className="delivery-option-hint">{price === null ? t("checkout.notAvailable") : m.value === "domicile" ? t("checkout.address") : t("checkout.stopdesk")}</span>
                </span>
                <span className="delivery-option-price">{price === null ? "—" : formatPrice(price)}</span>
              </label>
            );
          })}
        </fieldset>
        {served
          ? <p className="muted" style={{ fontSize: 13 }}>{t("checkout.estimated", { delay: selected?.delay ?? "" })}</p>
          : <p className="error" role="alert">{t("checkout.notServed", { wilaya })}</p>}

        <label htmlFor="address">{method === "stopdesk" ? t("checkout.stopdesk") : t("checkout.address")}</label>
        <input id="address" required autoComplete="street-address" value={address} onChange={e => setAddress(e.target.value)} />

        <ul className="cart-lines" aria-label={t("cart.itemsLabel")}>
          {items.map(i => {
            const p = tp(i.product);
            const ariaName = i.color ? `${p.name} (${i.color})` : p.name;
            return (
              <li className="cart-line" key={cartLineKey(i)}>
                <Image className="cart-line-photo" src={productImageUrl(p)} alt={p.name} width={54} height={54} sizes="54px" loading="lazy" />
                <div className="cart-line-info">
                  <span className="cart-line-name">
                    {p.name}
                    {i.color && <span className="cart-line-color"> — {i.color}</span>}
                  </span>
                  <span className="cart-line-price">{formatPrice(p.price)} {t("checkout.each")}</span>
                </div>
                <div className="qty-stepper" role="group" aria-label={t("cart.quantity", { name: ariaName })}>
                  <button type="button" aria-label={t("cart.decrease", { name: ariaName })}
                    disabled={i.qty <= 1} onClick={() => i.color ? setQty(i.product.id, i.qty - 1, i.color) : setQty(i.product.id, i.qty - 1)}>−</button>
                  <span aria-live="polite">{i.qty}</span>
                  <button type="button" aria-label={t("cart.increase", { name: ariaName })}
                    disabled={i.qty >= i.product.stock} onClick={() => i.color ? setQty(i.product.id, i.qty + 1, i.color) : setQty(i.product.id, i.qty + 1)}>+</button>
                </div>
                <span className="cart-line-total">{formatPrice(p.price * i.qty)}</span>
                <button type="button" className="cart-line-remove" aria-label={t("cart.remove", { name: ariaName })}
                  onClick={() => i.color ? remove(i.product.id, i.color) : remove(i.product.id)}>{t("cart.removeShort")}</button>
              </li>
            );
          })}
        </ul>
        {!items.length && <p className="muted" style={{ fontSize: 13 }}>{t("checkout.empty")} <Link href="/shop" className="inline-link">{t("checkout.continue")}</Link>.</p>}
        <div className="row"><span>{t("checkout.subtotal")}</span><span>{formatPrice(subtotal)}</span></div>
        <div className="row"><span>{t("checkout.deliveryFee")}</span><span>{unavailable ? t("checkout.unavailable") : formatPrice(delivery)}</span></div>
        <div className="row"><strong>{t("checkout.total")}</strong><strong>{formatPrice(total)}</strong></div>
        <p className="muted" style={{ fontSize: 13 }}>{t("checkout.codNote")}</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn red" style={{ marginTop: 18, width: "100%" }} disabled={busy || !items.length || unavailable}>{busy ? t("checkout.placing") : t("checkout.place")}</button>
      </form>
    </main>
  );
}
