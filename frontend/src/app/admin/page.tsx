"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import AdminShell, { useAdminAccess } from "@/components/AdminShell";
import StatusPill from "@/components/StatusPill";
import { getAllOrders } from "@/lib/orders";
import { formatPrice, getAllProducts } from "@/lib/products";
import { stockLevel } from "@/lib/stock";
import type { Order, Product } from "@/lib/types";

function shortId(id: string): string { return id.slice(0, 8); }

function formatDate(value: number): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : "Please try again.";
}

function Dashboard() {
  const allowed = useAdminAccess();
  const [data, setData] = useState<{ orders: Order[]; products: Product[] } | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    setError("");
    Promise.all([getAllOrders(), getAllProducts()])
      .then(([orders, products]) => { if (!cancelled) setData({ orders, products }); })
      .catch(err => { if (!cancelled) setError("Could not load dashboard data: " + message(err)); });
    return () => { cancelled = true; };
  }, [allowed, attempt]);

  if (error) {
    return (
      <div className="admin-state">
        <h2 className="serif" style={{ fontSize: 28 }}>Dashboard unavailable</h2>
        <p className="muted" style={{ margin: "8px 0 18px" }}>{error}</p>
        <button className="btn red" type="button" onClick={() => setAttempt(n => n + 1)}>Try again</button>
      </div>
    );
  }
  if (!data) return <div className="admin-state"><p className="muted">Loading dashboard…</p></div>;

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
    { label: "Total orders", value: String(orders.length), note: "All time" },
    { label: "Pending orders", value: String(pending), note: "Awaiting a status update" },
    { label: "Total revenue", value: formatPrice(revenue), note: "Excludes cancelled orders" },
    { label: "Products", value: String(products.length), note: lowStock + " low stock · " + outOfStock + " out of stock" },
  ];

  return (
    <>
      <section className="stat-grid" aria-label="Store at a glance">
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
          <h2 className="serif" id="quick-actions-heading">Quick actions</h2>
        </div>
        <div className="admin-quick-grid">
          <Link href="/admin/orders" className="admin-quick">
            <span className="script">01</span>
            <strong className="serif">Review orders</strong>
            <span className="muted">Update statuses and check delivery details.</span>
            <span className="admin-quick-arrow" aria-hidden="true">→</span>
          </Link>
          <Link href="/admin/products" className="admin-quick">
            <span className="script">02</span>
            <strong className="serif">Manage products</strong>
            <span className="muted">Add, edit and restock the catalog.</span>
            <span className="admin-quick-arrow" aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <section className="admin-section" aria-labelledby="recent-orders-heading">
        <div className="admin-section-head">
          <h2 className="serif" id="recent-orders-heading">Recent orders</h2>
          <Link href="/admin/orders" className="admin-text-link">View all →</Link>
        </div>
        {recent.length === 0 ? (
          <div className="admin-state">
            <p className="serif" style={{ fontSize: 26 }}>No orders yet</p>
            <p className="muted">When a customer places an order it will appear here.</p>
          </div>
        ) : (
          <div className="admin-list admin-recent" role="table" aria-label="Five most recent orders">
            <div className="admin-recent-head" role="row">
              <span role="columnheader">Order</span>
              <span role="columnheader">Customer</span>
              <span role="columnheader">Date</span>
              <span role="columnheader">Status</span>
              <span role="columnheader">Total</span>
            </div>
            {recent.map(o => (
              <div className="admin-recent-row" role="row" key={o.id}>
                <span role="cell" className="mono">#{shortId(o.id)}</span>
                <span role="cell">{o.customer?.name || "Guest"}</span>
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
  return (
    <AdminShell title="Overview" description="A quiet look at orders, revenue and the state of your catalog.">
      <Dashboard />
    </AdminShell>
  );
}
