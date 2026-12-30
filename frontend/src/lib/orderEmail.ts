import type { Order } from "./types";

export interface OrderEmail {
  subject: string;
  text: string;
  html: string;
}

function formatDa(value: number): string {
  const amount = Number.isFinite(value) ? value : 0;
  return amount.toLocaleString("en-US").replace(/,/g, " ") + " DA";
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Build the plain-text + HTML email the store owner receives for a new order. */
export function buildOrderNotificationEmail(order: Order, siteUrl: string): OrderEmail {
  const shortId = order.id.slice(0, 8);
  const name = order.customer?.name || "Guest";
  const phone = order.customer?.phone || "—";
  const items = Array.isArray(order.items) ? order.items : [];
  const deliveryLabel = order.deliveryMethod === "stopdesk"
    ? "Stopdesk pickup"
    : order.deliveryMethod === "domicile"
      ? "Home delivery"
      : "Delivery";
  const link = siteUrl.replace(/\/+$/, "") + "/admin/orders";
  const subject = `New order #${shortId} — ${formatDa(order.total)}`;

  const itemLines = items.map(item => {
    const option = item.option ?? item.color;
    const label = option ? ` (${option})` : "";
    return `${item.name}${label} × ${item.qty} — ${formatDa(item.price * item.qty)}`;
  });

  const text = [
    `New order #${shortId} on Deava Store`,
    "",
    `Customer: ${name}`,
    `Phone: ${phone}`,
    `Wilaya: ${order.wilaya || "—"}`,
    `Address: ${order.address || "—"}`,
    `Delivery: ${deliveryLabel}`,
    "",
    "Items:",
    ...itemLines.map(line => `- ${line}`),
    "",
    `Subtotal: ${formatDa(order.subtotal)}`,
    `Delivery: ${formatDa(order.delivery)}`,
    `Total: ${formatDa(order.total)}`,
    "",
    `Order ID: ${order.id}`,
    `Open admin orders: ${link}`,
  ].join("\n");

  const htmlItems = items.map(item => {
    const option = item.option ?? item.color;
    const label = option ? ` <span style="color:#6c3a4b">(${escapeHtml(option)})</span>` : "";
    return `<li>${escapeHtml(item.name)}${label} × ${escapeHtml(String(item.qty))} — ${escapeHtml(formatDa(item.price * item.qty))}</li>`;
  }).join("");

  const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#241a20;line-height:1.5;max-width:560px">
  <h2 style="margin:0 0 12px">New order #${escapeHtml(shortId)}</h2>
  <p style="margin:0 0 8px"><strong>${escapeHtml(name)}</strong> · ${escapeHtml(phone)}</p>
  <p style="margin:0 0 12px">${escapeHtml(order.wilaya || "—")} — ${escapeHtml(order.address || "—")}<br>${escapeHtml(deliveryLabel)}</p>
  <ul style="padding-left:18px;margin:0 0 12px">${htmlItems}</ul>
  <p style="margin:0">Subtotal: ${escapeHtml(formatDa(order.subtotal))}<br>Delivery: ${escapeHtml(formatDa(order.delivery))}<br><strong>Total: ${escapeHtml(formatDa(order.total))}</strong></p>
  <p style="margin:16px 0 0;font-size:12px;color:#777">Order ID: ${escapeHtml(order.id)}</p>
  <p style="margin:12px 0 0"><a href="${escapeHtml(link)}" style="color:#6c3a4b">Open admin orders</a></p>
</div>`;

  return { subject, text, html };
}
