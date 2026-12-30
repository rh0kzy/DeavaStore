"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import AdminShell, { useAdminAccess } from "@/components/AdminShell";
import StatusPill from "@/components/StatusPill";
import { useLanguage } from "@/context/LanguageContext";
import { subscribeAllOrders } from "@/lib/orders";
import { formatPrice, subscribeAllProducts } from "@/lib/products";
import { stockLevel } from "@/lib/stock";
import type { Order, Product } from "@/lib/types";

function shortId(id: string): string { return id.slice(0, 8); }

function formatDate(value: number): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function Dashboard() {
  const allowed = useAdminAccess();
  const { t } = useLanguage();
  const [data, setData] = useState<{ orders: Order[]; products: Product[] } | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    setError("");
    let orders: Order[] | null = null;
    let products: Product[] | null = null;
    const publish = () => { if (!cancelled && orders && products) setData({ orders, products }); };
    const fail = (err: unknown) => {
      if (!cancelled) setError(t("admin.couldNotLoadDashboard", { error: err instanceof Error ? err.message : t("admin.pleaseTryAgain") }));
    };
    const unsubOrders = subscribeAllOrders(list => { orders = list; publish(); }, fail);
    const unsubProducts = subscribeAllProducts(list => { products = list; publish(); }, fail);
    return () => { cancelled = true; unsubOrders(); unsubProducts(); };
  }, [allowed, attempt, t]);

  if (error) {
    return (
      <div className="admin-state">
        <h2 className="serif" style={{ fontSize: 28 }}>{t("admin.dashboardUnavailable")}</h2>
        <p className="muted" style={{ margin: "8px 0 18px" }}>{error}</p>
        <button className="btn red" type="button" onClick={() => setAttempt(n => n + 1)}>{t("cart.retry")}</button>
      </div>
    );
  }
  if (!data) return <div className="admin-state"><p className="muted">{t("admin.loadingDashboard")}</p></div>;

  const orders = data.orders;
  const products = data.products;
  const pending = orders.filter(o => o.status === "pending").length;
  const revenue = orders
    .filter(o => o.status !== "cancelled")
    .reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const lowStock = products.filter(p => stockLevel(p.stock) === "low").length;
  const outOfStock = products.filter(p => stockLevel(p.stock) === "out").length;
  const recent = [...orders].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);

  const stats = [
    { label: t("admin.totalOrders"), value: String(orders.length), note: t("admin.allTime") },
    { label: t("admin.pendingOrders"), value: String(pending), note: t("admin.awaitingStatus") },
    { label: t("admin.totalRevenue"), value: formatPrice(revenue), note: t("admin.excludesCancelled") },
    {
      label: t("admin.productsCount"), value: String(products.length),
      note: t("admin.lowStock", { count: lowStock }) + " · " + t("admin.outOfStock", { count: outOfStock }),
    },
  ];

  return (
    <>
      <section className="stat-grid" aria-label={t("admin.glance")}>
        {stats.map(stat => (
          <article className="stat-card" key={stat.label}>
            <p className="stat-label">{stat.label}</p>
            <p className="stat-value serif">{stat.value}</p>
            <p className="stat-note">{stat.note}</p>
          </article>
        ))}
      </section>

      <section className="admin-section" aria-labelledby="quick-actions-heading">
        <div className="admin-section-head">
          <h2 className="serif" id="quick-actions-heading">{t("admin.quickActions")}</h2>
        </div>
        <div className="admin-quick-grid">
          <Link href="/admin/orders" className="admin-quick">
            <span className="script">01</span>
            <strong className="serif">{t("admin.reviewOrders")}</strong>
            <span className="muted">{t("admin.reviewOrdersHint")}</span>
            <span className="admin-quick-arrow" aria-hidden="true">→</span>
          </Link>
          <Link href="/admin/products" className="admin-quick">
            <span className="script">02</span>
            <strong className="serif">{t("admin.manageProducts")}</strong>
            <span className="muted">{t("admin.manageProductsHint")}</span>
            <span className="admin-quick-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="admin-section" aria-labelledby="recent-orders-heading">
        <div className="admin-section-head">
          <h2 className="serif" id="recent-orders-heading">{t("admin.recentOrders")}</h2>
          <Link href="/admin/orders" className="admin-text-link">{t("admin.viewAll")}</Link>
        </div>
        {recent.length === 0 ? (
          <div className="admin-state">
            <p className="serif" style={{ fontSize: 26 }}>{t("admin.noOrdersYet")}</p>
            <p className="muted">{t("admin.noOrdersHint")}</p>
          </div>
        ) : (
          <div className="admin-list admin-recent" role="table" aria-label={t("admin.fiveRecent")}>
            <div className="admin-recent-head" role="row">
              <span role="columnheader">{t("admin.order")}</span>
              <span role="columnheader">{t("admin.customer")}</span>
              <span role="columnheader">{t("admin.date")}</span>
              <span role="columnheader">{t("admin.status")}</span>
              <span role="columnheader">{t("admin.total")}</span>
            </div>
            {recent.map(o => (
              <div className="admin-recent-row" role="row" key={o.id}>
                <span role="cell" className="mono">#{shortId(o.id)}</span>
                <span role="cell">{o.customer?.name || t("admin.guest")}</span>
                <span role="cell" className="muted">{formatDate(o.createdAt)}</span>
                <span role="cell"><StatusPill status={o.status} /></span>
                <span role="cell">{formatPrice(o.total)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export default function AdminHome() {
  const { t } = useLanguage();
  return (
    <AdminShell title={t("admin.overview")} description={t("admin.overviewDescription")}>
      <Dashboard />
    </AdminShell>
  );
}
