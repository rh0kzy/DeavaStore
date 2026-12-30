"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { getMyOrders } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import type { Order } from "@/lib/types";

export default function Orders() {
  const { user, loading } = useAuth();
  const { t, ts } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState(false);
  const [fetched, setFetched] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    getMyOrders(user.uid)
      .then(list => { if (!cancelled) { setOrders(list); setFetched(true); } })
      .catch(() => { if (!cancelled) { setError(true); setFetched(true); } });
    return () => { cancelled = true; };
  }, [user]);

  if (loading) return <main className="wrap"><p className="muted">{t("orders.loading")}</p></main>;
  if (!user) return (
    <main className="wrap panel center">
      <p className="muted">{t("orders.login")}</p>
      <Link className="btn red" href="/login" style={{ marginTop: 16 }}>{t("nav.login")}</Link>
    </main>
  );
  return (
    <main className="wrap"><h1 className="serif" style={{ fontSize: 40 }}>{t("orders.title")}</h1>
      {error && <p className="error" role="alert">{t("orders.session")} <Link className="inline-link" href="/login">{t("nav.login")}</Link></p>}
      {!fetched ? <p className="muted">{t("orders.loading")}</p>
        : !orders.length && !error ? <p className="muted" style={{ marginTop: 24 }}>{t("orders.empty")}</p>
        : orders.map(o => (
          <div className="panel" key={o.id}>
            <div className="row"><span><strong>{t("orders.order")} {o.id.slice(0, 8)}</strong></span><span>{ts(o.status)}</span></div>
            {o.items.map(i => <div className="row" key={`${i.productId}::${i.color ?? ""}`}><span>{i.name}{i.color ? ` — ${i.color}` : ""} × {i.qty}</span><span>{formatPrice(i.price * i.qty)}</span></div>)}
            <div className="row"><strong>{t("checkout.total")}</strong><strong>{formatPrice(o.total)}</strong></div>
          </div>
        ))}
    </main>
  );
}
