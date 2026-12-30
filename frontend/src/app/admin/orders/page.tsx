"use client";
import { Fragment, useEffect, useMemo, useState } from "react";
import AdminShell, { useAdminAccess } from "@/components/AdminShell";
import StatusPill from "@/components/StatusPill";
import { useLanguage } from "@/context/LanguageContext";
import { deleteOrder, setOrderStatus, subscribeAllOrders } from "@/lib/orders";
import { formatPrice } from "@/lib/products";
import type { Order, OrderStatus } from "@/lib/types";
import { statusLabel } from "@/lib/i18n";

const STATUSES: OrderStatus[] = ["pending", "confirmed", "shipped", "delivered", "cancelled"];
const FILTERS = ["all", ...STATUSES] as const;
type Filter = (typeof FILTERS)[number];

function shortId(id: string): string { return id.slice(0, 8); }

function formatDate(value: number): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

function OrdersDashboard() {
  const allowed = useAdminAccess();
  const { t, lang } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updateError, setUpdateError] = useState("");
  const [deleteError, setDeleteError] = useState("");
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
    const unsubscribe = subscribeAllOrders(list => {
      if (!cancelled) { setOrders(list); setLoading(false); }
    }, err => {
      if (!cancelled) { setError(t("admin.couldNotLoadOrders", { error: err instanceof Error ? err.message : t("admin.pleaseTryAgain") })); setLoading(false); }
    });
    return () => { cancelled = true; unsubscribe(); };
  }, [allowed, attempt, t]);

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
      setUpdateError(t("admin.couldNotUpdate", { id: shortId(order.id), error: err instanceof Error ? err.message : t("admin.pleaseTryAgain") }));
    } finally {
      setBusyId(null);
    }
  };

  const removeOrder = async (order: Order) => {
    if (!window.confirm(t("admin.deleteOrderConfirm", { id: shortId(order.id) }))) return;
    setDeleteError("");
    setBusyId(order.id);
    try {
      await deleteOrder(order.id);
      setOrders(prev => prev.filter(o => o.id !== order.id));
      setExpanded(prev => (prev === order.id ? null : prev));
    } catch (err) {
      setDeleteError(t("admin.couldNotDeleteOrder", { id: shortId(order.id), error: err instanceof Error ? err.message : t("admin.pleaseTryAgain") }));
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
          <button className="btn ghost" type="button" onClick={() => setAttempt(n => n + 1)}>{t("cart.retry")}</button>
        </div>
      )}
      {updateError && <div className="admin-alert error" role="alert">{updateError}</div>}
      {deleteError && <div className="admin-alert error" role="alert">{deleteError}</div>}

      {loading ? (
        <div className="admin-state"><p className="muted">{t("admin.loadingOrders")}</p></div>
      ) : (
        <>
          <div className="admin-toolbar">
            <div className="admin-filters" role="group" aria-label={t("admin.filterStatus")}>
              <span className="admin-toolbar-label">{t("admin.status")}</span>
              <div className="chips">
                {FILTERS.map(f => (
                  <button className="chip" type="button" key={f}
                    aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {f === "all" ? t("admin.all") : statusLabel(lang, f)}
                  </button>
                ))}
              </div>
            </div>
            <label className="admin-search">
              <span aria-hidden="true">⌕</span>
              <span className="sr-only">{t("admin.searchOrders")}</span>
              <input type="search" value={query} placeholder={t("admin.searchOrdersPlaceholder")}
                onChange={e => setQuery(e.target.value)} />
            </label>
          </div>

          <p className="admin-count">{t("admin.showing", { visible: visible.length, total: orders.length })}</p>

          {isEmpty ? (
            <div className="admin-state">
              <p className="serif" style={{ fontSize: 26 }}>{t("admin.noOrdersYet")}</p>
              <p className="muted">{t("admin.noOrdersHint2")}</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="admin-state">
              <p className="serif" style={{ fontSize: 26 }}>{t("admin.noMatchingOrders")}</p>
              <p className="muted">{t("admin.noMatchingOrdersHint")}</p>
              <button className="btn ghost" type="button" onClick={() => { setFilter("all"); setQuery(""); }}>{t("admin.clearFilters")}</button>
            </div>
          ) : (
            <div className="admin-list admin-table-scroll">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th scope="col">{t("admin.order")}</th>
                    <th scope="col">{t("admin.customer")}</th>
                    <th scope="col">{t("admin.items")}</th>
                    <th scope="col">{t("admin.total")}</th>
                    <th scope="col">{t("admin.status")}</th>
                    <th scope="col">{t("admin.date")}</th>
                    <th scope="col">{t("admin.action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(o => {
                    const open = expanded === o.id;
                    const itemCount = o.items.reduce((sum, i) => sum + i.qty, 0);
                    return (
                      <Fragment key={o.id}>
                        <tr className={"admin-row" + (open ? " open" : "")} onClick={() => setExpanded(open ? null : o.id)}>
                          <td data-label={t("admin.order")}>
                            <button className="admin-order-toggle" type="button" aria-expanded={open}
                              aria-controls={"order-detail-" + o.id}
                              onClick={e => { e.stopPropagation(); setExpanded(open ? null : o.id); }}>
                              <span className="mono">#{shortId(o.id)}</span>
                              <span className="admin-order-chevron" aria-hidden="true">▾</span>
                            </button>
                          </td>
                          <td data-label={t("admin.customer")}>
                            <span className="admin-cell-main">{o.customer?.name || t("admin.guest")}</span>
                            <span className="admin-cell-sub mono">{o.customer?.phone || "—"}</span>
                          </td>
                          <td data-label={t("admin.items")}>{t(itemCount === 1 ? "admin.itemCount" : "admin.itemCountPlural", { count: itemCount })}</td>
                          <td data-label={t("admin.total")}><span className="admin-cell-main">{formatPrice(o.total)}</span></td>
                          <td data-label={t("admin.status")}><StatusPill status={o.status} /></td>
                          <td data-label={t("admin.date")} className="muted">{formatDate(o.createdAt)}</td>
                          <td data-label={t("admin.action")} onClick={e => e.stopPropagation()}>
                            <div className="admin-order-actions">
                              <label className="sr-only" htmlFor={"status-" + o.id}>{t("admin.status")} #{shortId(o.id)}</label>
                              <select id={"status-" + o.id} className="admin-status-select" value={o.status}
                                disabled={busyId === o.id}
                                onChange={e => void changeStatus(o, e.target.value as OrderStatus)}>
                                {STATUSES.map(s => <option key={s} value={s}>{statusLabel(lang, s)}</option>)}
                              </select>
                              <button type="button" className="btn ghost admin-btn-sm" disabled={busyId === o.id}
                                aria-label={t("admin.deleteOrderLabel", { id: shortId(o.id) })}
                                onClick={() => void removeOrder(o)}>{t("admin.delete")}</button>
                            </div>
                          </td>
                        </tr>
                        {open && (
                          <tr className="admin-order-detail" id={"order-detail-" + o.id}>
                            <td colSpan={7}>
                              <div className="admin-detail-grid">
                                <div>
                                  <p className="admin-detail-label">{t("admin.deliveryAddress")}</p>
                                  <p>{o.wilaya || "—"}, {o.address || "—"}</p>
                                  <p className="muted">
                                    {o.deliveryMethod === "stopdesk" ? t("checkout.stopdeskPickup") : o.deliveryMethod === "domicile" ? t("checkout.homeDelivery") : t("checkout.delivery") + " —"}
                                  </p>
                                  <p className="muted">{t("admin.order")} #{o.id}</p>
                                </div>
                                <div>
                                  <p className="admin-detail-label">{t("admin.items")}</p>
                                  {o.items.map(i => {
                                    const selected = i.option ?? i.color;
                                    return (
                                      <div className="admin-detail-line" key={`${i.productId}::${selected ?? ""}`}>
                                        <span>{i.name}{selected ? ` — ${selected}` : ""} × {i.qty}</span>
                                        <span>{formatPrice(i.price * i.qty)}</span>
                                      </div>
                                    );
                                  })}
                                  <div className="admin-detail-line">
                                    <span>{t("admin.subtotal")}</span><span>{formatPrice(o.subtotal)}</span>
                                  </div>
                                  <div className="admin-detail-line">
                                    <span>{t("admin.deliveryFee")}</span><span>{formatPrice(o.delivery)}</span>
                                  </div>
                                  <div className="admin-detail-line admin-detail-total">
                                    <span>{t("admin.total")}</span><span>{formatPrice(o.total)}</span>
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
            <p className="admin-hint">{t("admin.orderHint")}</p>
          )}
        </>
      )}
    </>
  );
}

export default function AdminOrders() {
  const { t } = useLanguage();
  return (
    <AdminShell title={t("admin.ordersTitle")} description={t("admin.ordersDescription")}>
      <OrdersDashboard />
    </AdminShell>
  );
}
