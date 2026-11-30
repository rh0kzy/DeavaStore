"use client";
import { Fragment, useEffect, useMemo, useState } from "react";
import AdminShell, { useAdminAccess } from "@/components/AdminShell";
import StatusPill from "@/components/StatusPill";
import { getAllOrders, setOrderStatus } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import type { Order, OrderStatus } from "@/lib/types";

const STATUSES: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const FILTERS = ["all", ...STATUSES] as const;
type Filter = (typeof FILTERS)[number];

function shortId(id: string): string { return id.slice(0, 8); }

function formatDate(value: number): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function message(err: unknown): string {
  return err instanceof Error ? err.message : "Please try again.";
}

function OrdersDashboard() {
  const allowed = useAdminAccess();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!allowed) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    getAllOrders()
      .then(list => { if (!cancelled) { setOrders(list); setLoading(false); } })
      .catch(err => { if (!cancelled) { setError("Could not load orders: " + message(err)); setLoading(false); } });
    return () => { cancelled = true; };
  }, [allowed, attempt]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(o => {
      const matchesStatus = filter === "all" || o.status === filter;
      const matchesQuery = !q || o.id.toLowerCase().includes(q) || (o.customer?.name ?? "").toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [orders, filter, query]);

  const changeStatus = async (order: Order, status: OrderStatus) => {
    if (status === order.status) return;
    setUpdateError("");
    setBusyId(order.id);
    try {
      await setOrderStatus(order.id, status);
      setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status } : o));
    } catch (err) {
      setUpdateError("Could not update order #" + shortId(order.id) + ": " + message(err));
    } finally {
      setBusyId(null);
    }
  };

  const isEmpty = orders.length === 0;

  return (
    <>
      {error && (
        <div className="admin-alert error" role="alert">
          <span>{error}</span>
          <button className="btn ghost" type="button" onClick={() => setAttempt(n => n + 1)}>Try again</button>
        </div>
      )}
      {updateError && <div className="admin-alert error" role="alert">{updateError}</div>}

      {loading ? (
        <div className="admin-state"><p className="muted">Loading orders…</p></div>
      ) : (
        <>
          <div className="admin-toolbar">
            <div className="admin-filters" role="group" aria-label="Filter orders by status">
              <span className="admin-toolbar-label">Status</span>
              <div className="chips">
                {FILTERS.map(f => (
                  <button className="chip" type="button" key={f}
                    aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {f === "all" ? "All" : f}
                  </button>
                ))}
              </div>
            </div>
            <label className="admin-search">
              <span aria-hidden="true">⌕</span>
              <span className="sr-only">Search orders by id or customer</span>
              <input type="search" value={query} placeholder="Search id or customer"
                onChange={e => setQuery(e.target.value)} />
            </label>
          </div>

          <p className="admin-count">Showing {visible.length} of {orders.length} orders</p>

          {isEmpty ? (
            <div className="admin-state">
              <p className="serif" style={{ fontSize: 26 }}>No orders yet</p>
              <p className="muted">Orders placed in the shop will appear here for review.</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="admin-state">
              <p className="serif" style={{ fontSize: 26 }}>No matching orders</p>
              <p className="muted">Try another status filter or search term.</p>
              <button className="btn ghost" type="button" onClick={() => { setFilter("all"); setQuery(""); }}>Clear filters</button>
            </div>
          ) : (
            <div className="admin-list admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Items</th>
                    <th scope="col">Total</th>
                    <th scope="col">Status</th>
                    <th scope="col">Date</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(o => {
                    const open = expanded === o.id;
                    const itemCount = o.items.reduce((sum, i) => sum + i.qty, 0);
                    return (
                      <Fragment key={o.id}>
                        <tr className={"admin-row" + (open ? " open" : "")} onClick={() => setExpanded(open ? null : o.id)}>
                          <td data-label="Order">
                            <button className="admin-order-toggle" type="button" aria-expanded={open}
                              aria-controls={"order-detail-" + o.id}
                              onClick={e => { e.stopPropagation(); setExpanded(open ? null : o.id); }}>
                              <span className="mono">#{shortId(o.id)}</span>
                              <span className="admin-order-chevron" aria-hidden="true">▾</span>
                            </button>
                          </td>
                          <td data-label="Customer">
                            <span className="admin-cell-main">{o.customer?.name || "Guest"}</span>
                            <span className="admin-cell-sub mono">{o.customer?.phone || "—"}</span>
                          </td>
                          <td data-label="Items">{itemCount} {itemCount === 1 ? "item" : "items"}</td>
                          <td data-label="Total"><span className="admin-cell-main">{formatPrice(o.total)}</span></td>
                          <td data-label="Status"><StatusPill status={o.status} /></td>
                          <td data-label="Date" className="muted">{formatDate(o.createdAt)}</td>
                          <td data-label="Action" onClick={e => e.stopPropagation()}>
                            <label className="sr-only" htmlFor={"status-" + o.id}>Change status for order #{shortId(o.id)}</label>
                            <select id={"status-" + o.id} className="admin-status-select" value={o.status}
                              disabled={busyId === o.id}
                              onChange={e => void changeStatus(o, e.target.value as OrderStatus)}>
                              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </td>
                        </tr>
                        {open && (
                          <tr className="admin-order-detail" id={"order-detail-" + o.id}>
                            <td colSpan={7}>
                              <div className="admin-detail-grid">
                                <div>
                                  <p className="admin-detail-label">Delivery address</p>
                                  <p>{o.wilaya || "—"}, {o.address || "—"}</p>
                                  <p className="muted">
                                    {o.deliveryMethod === "stopdesk" ? "Stopdesk pickup" : o.deliveryMethod === "domicile" ? "Home delivery" : "Delivery method —"}
                                  </p>
                                  <p className="muted">Order #{o.id}</p>
                                </div>
                                <div>
                                  <p className="admin-detail-label">Items</p>
                                  {o.items.map(i => (
                                    <div className="admin-detail-line" key={i.productId}>
                                      <span>{i.name} × {i.qty}</span>
                                      <span>{formatPrice(i.price * i.qty)}</span>
                                    </div>
                                  ))}
                                  <div className="admin-detail-line">
                                    <span>Subtotal</span><span>{formatPrice(o.subtotal)}</span>
                                  </div>
                                  <div className="admin-detail-line">
                                    <span>Delivery</span><span>{formatPrice(o.delivery)}</span>
                                  </div>
                                  <div className="admin-detail-line admin-detail-total">
                                    <span>Total</span><span>{formatPrice(o.total)}</span>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!isEmpty && visible.length > 0 && (
            <p className="admin-hint">Select an order number (or its row) to see the delivery address and item lines.</p>
          )}
        </>
      )}
    </>
  );
}

export default function AdminOrders() {
  return (
    <AdminShell title="Orders" description="Review incoming orders, delivery details and their current status.">
      <OrdersDashboard />
    </AdminShell>
  );
}
