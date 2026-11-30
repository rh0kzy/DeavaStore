"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { getMyOrders } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import type { Order } from "@/lib/types";

export default function Orders() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => { if (user) getMyOrders(user.uid).then(setOrders).catch(() => setOrders([])); }, [user]);
  if (loading) return <main className="wrap"><p className="muted">Loading…</p></main>;
  if (!user) return <main className="wrap panel center"><p className="muted">Log in to see your orders.</p><a className="btn red" href="/login">Log in</a></main>;
  return (
    <main className="wrap"><h1 className="serif" style={{fontSize:40}}>My orders</h1>
      {!orders.length ? <p className="muted" style={{marginTop:24}}>No orders yet.</p> : orders.map(o => (
        <div className="panel" key={o.id}>
          <div className="row"><span><strong>Order {o.id.slice(0,8)}</strong></span><span>{o.status}</span></div>
          {o.items.map(i => <div className="row" key={i.productId}><span>{i.name} × {i.qty}</span><span>{formatPrice(i.price * i.qty)}</span></div>)}
          <div className="row"><strong>Total</strong><strong>{formatPrice(o.total)}</strong></div>
        </div>
      ))}
    </main>
  );
}
