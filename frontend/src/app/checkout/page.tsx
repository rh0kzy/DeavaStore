"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { cartTotals, useCart } from "@/context/CartContext";
import { useLanguage } from "@/context/LanguageContext";
import { placeOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import { productImageUrl } from "@/lib/productImages";
import { DELIVERY_METHODS, WILAYAS, deliveryFee, getWilaya, isWilayaServed } from "@/lib/delivery";
import type { DeliveryMethod } from "@/lib/delivery";

const DEFAULT_WILAYA = WILAYAS.find(w => w.name === "Alger")?.name ?? WILAYAS[0].name;

export default function Checkout() {
  const { items, subtotal, clear, setQty, remove } = useCart();
  const { t } = useLanguage();
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [wilaya, setWilaya] = useState(DEFAULT_WILAYA); const [address, setAddress] = useState("");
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
      <p className="order-number">{t("checkout.number")}: <strong>#{done}</strong></p>
      <Link className="btn" href="/shop" style={{ marginTop: 16 }}>{t("checkout.keep")}</Link>
    </main>
  );

  return (
    <main className="wrap"><h1 className="serif" style={{ fontSize: 40 }}>{t("checkout.title")}</h1>
      <form className="panel" onSubmit={async e => {
        e.preventDefault(); setError("");
        const shortStock = items.find(i => i.product.stock < i.qty);
        if (shortStock) {
          setError(t("checkout.stockError", { name: shortStock.product.name, stock: shortStock.product.stock }));
          return;
        }
        setBusy(true);
        try {
          const id = await placeOrder({ name, phone, wilaya, address, deliveryMethod: method }, items);
          clear(); setDone(id);
        } catch (err) { setError(err instanceof Error ? err.message : "Could not place order."); }
        finally { setBusy(false); }
      }}>
        <p className="muted" style={{ marginBottom: 14 }}>No account needed. We confirm every order on WhatsApp.</p>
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
                  <span className="delivery-option-title">{m.label}</span>
                  <span className="delivery-option-hint">{price === null ? "Not available in this wilaya" : m.hint}</span>
                </span>
                <span className="delivery-option-price">{price === null ? "—" : formatPrice(price)}</span>
              </label>
            );
          })}
        </fieldset>
        {served
          ? <p className="muted" style={{ fontSize: 13 }}>Estimated delivery: {selected?.delay}.</p>
          : <p className="error" role="alert">Delivery is not available in {wilaya} yet. Please choose another wilaya.</p>}

        <label htmlFor="address">{method === "stopdesk" ? t("checkout.stopdesk") : t("checkout.address")}</label>
        <input id="address" required autoComplete="street-address" value={address} onChange={e => setAddress(e.target.value)} />

        <ul className="cart-lines" aria-label="Items in your cart">
          {items.map(i => (
            <li className="cart-line" key={i.product.id}>
              <Image className="cart-line-photo" src={productImageUrl(i.product)} alt={i.product.name} width={54} height={54} sizes="54px" loading="lazy" />
              <div className="cart-line-info">
                <span className="cart-line-name">{i.product.name}</span>
                <span className="cart-line-price">{formatPrice(i.product.price)} each</span>
              </div>
              <div className="qty-stepper" role="group" aria-label={"Quantity for " + i.product.name}>
                <button type="button" aria-label={"Decrease quantity of " + i.product.name}
                  disabled={i.qty <= 1} onClick={() => setQty(i.product.id, i.qty - 1)}>−</button>
                <span aria-live="polite">{i.qty}</span>
                <button type="button" aria-label={"Increase quantity of " + i.product.name}
                  disabled={i.qty >= i.product.stock} onClick={() => setQty(i.product.id, i.qty + 1)}>+</button>
              </div>
              <span className="cart-line-total">{formatPrice(i.product.price * i.qty)}</span>
              <button type="button" className="cart-line-remove" aria-label={"Remove " + i.product.name + " from cart"}
                onClick={() => remove(i.product.id)}>Remove</button>
            </li>
          ))}
        </ul>
        {!items.length && <p className="muted" style={{ fontSize: 13 }}>{t("checkout.empty")} <Link href="/shop" className="inline-link">{t("checkout.continue")}</Link>.</p>}
        <div className="row"><span>{t("checkout.subtotal")}</span><span>{formatPrice(subtotal)}</span></div>
        <div className="row"><span>{t("checkout.deliveryFee")}</span><span>{unavailable ? "Unavailable" : formatPrice(delivery)}</span></div>
        <div className="row"><strong>{t("checkout.total")}</strong><strong>{formatPrice(total)}</strong></div>
        <p className="muted" style={{ fontSize: 13 }}>Cash on delivery. We'll message or call you on WhatsApp to confirm before shipping.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn red" style={{ marginTop: 18, width: "100%" }} disabled={busy || !items.length || unavailable}>{busy ? t("checkout.placing") : t("checkout.place")}</button>
      </form>
    </main>
  );
}
