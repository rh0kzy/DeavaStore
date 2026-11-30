"use client";
import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { placeOrder } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import { WILAYAS } from "@/lib/types";

export default function Checkout() {
  const { user, profile, loading } = useAuth();
  const { items, subtotal, delivery, total, clear } = useCart();
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [wilaya, setWilaya] = useState("Alger"); const [address, setAddress] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (loading) return <main className="wrap"><p className="muted">Loading…</p></main>;
  if (!user) return <main className="wrap panel center"><h1 className="serif">Log in to checkout</h1><p className="muted">You need an account to place an order.</p><a className="btn red" href="/login" style={{marginTop:16}}>Log in</a></main>;
  if (done) return <main className="wrap panel center"><h1 className="script" style={{fontSize:48}}>Thank you</h1><p className="muted">Order received. We'll call you to confirm before shipping.</p><a className="btn" href="/orders" style={{marginTop:16}}>See my orders</a></main>;

  return (
    <main className="wrap"><h1 className="serif" style={{fontSize:40}}>Checkout</h1>
      <form className="panel" onSubmit={async e => {
        e.preventDefault(); setError(""); setBusy(true);
        try {
          if (!profile) throw new Error("Profile not loaded yet.");
          await placeOrder({ ...profile, name: name || profile.name, phone, wilaya, address }, items);
          clear(); setDone(true);
        } catch (err) { setError(err instanceof Error ? err.message : "Could not place order."); }
        finally { setBusy(false); }
      }}>
        <label htmlFor="name">Full name</label><input id="name" required defaultValue={profile?.name ?? ""} onChange={e => setName(e.target.value)} />
        <label htmlFor="phone">Phone</label><input id="phone" type="tel" required pattern="0[5-7][0-9]{8}" placeholder="0X XX XX XX XX" value={phone} onChange={e => setPhone(e.target.value)} />
        <label htmlFor="wilaya">Wilaya</label><select id="wilaya" value={wilaya} onChange={e => setWilaya(e.target.value)}>{WILAYAS.map(w => <option key={w}>{w}</option>)}</select>
        <label htmlFor="address">Address</label><input id="address" required value={address} onChange={e => setAddress(e.target.value)} />
        <div style={{marginTop:20}}>{items.map(i => <div className="row" key={i.product.id}><span>{i.product.name} × {i.qty}</span><span>{formatPrice(i.product.price * i.qty)}</span></div>)}</div>
        <div className="row"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
        <div className="row"><span>Delivery</span><span>{delivery ? formatPrice(delivery) : "Free"}</span></div>
        <div className="row"><strong>Total to pay</strong><strong>{formatPrice(total)}</strong></div>
        <p className="muted" style={{fontSize:13}}>Cash on delivery. We'll call you to confirm before shipping.</p>
        {error && <p className="error">{error}</p>}
        <button className="btn red" style={{marginTop:18,width:"100%"}} disabled={busy || !items.length}>{busy ? "Placing order…" : "Place order"}</button>
      </form>
    </main>
  );
}
