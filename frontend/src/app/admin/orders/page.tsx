"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { isAdmin } from "@/lib/admin";
import { getAllOrders, setOrderStatus } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import type { Order, OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["pending","confirmed","shipped","delivered","cancelled"];

export default function AdminOrders() {
  const { user, loading } = useAuth();
  const [allowed, setAllowed] = useState(false);
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => { if (user) isAdmin(user.uid).then(a => { setAllowed(a); if (a) getAllOrders().then(setOrders); }); }, [user]);
  if (loading) return <main className="wrap"><p className="muted">Loading…</p></main>;
  if (!allowed) return <main className="wrap panel center"><p className="muted">Access denied.</p></main>;
  return <main className="wrap"><h1 className="serif" style={{fontSize:44}}>Orders</h1>
    {!orders.length ? <p className="muted">No orders yet.</p> : orders.map(o => (
      <div className="panel" key={o.id}>
        <div className="row"><span><strong>{o.id}</strong> · {o.customer.name} · {o.customer.phone}</span><span>{formatPrice(o.total)}</span></div>
        <p className="muted">{o.wilaya}, {o.address}</p>
        {o.items.map(i => <div className="row" key={i.productId}><span>{i.name} × {i.qty}</span><span>{formatPrice(i.price * i.qty)}</span></div>)}
        <label htmlFor={'status-' + o.id}>Status</label>
        <select id={'status-' + o.id} value={o.status} onChange={async e => {
          const status = e.target.value as OrderStatus;
          await setOrderStatus(o.id, status);
          setOrders(prev => prev.map(x => x.id === o.id ? { ...x, status } : x));
        }}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
      </div>
    ))}
  </main>;
}
