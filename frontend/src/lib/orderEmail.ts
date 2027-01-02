import type { Order } from "./types";

export interface OrderEmail {
  subject: string;
  text: string;
  html: string;
}

// Match the storefront palette without relying on its stylesheet in inboxes.
const colors = {
  background: "#0b090c",
  panel: "#171016",
  bone: "#fbf9f6",
  muted: "#a3929b",
  line: "#382731",
  garnet: "#6c3a4b",
  silver: "#dfd2d7",
};
const serif = "Georgia, 'Times New Roman', serif";
const sectionHeading = `margin:0 0 12px;font:normal 23px/1.25 ${serif};color:${colors.bone}`;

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
  const wilaya = order.wilaya || "—";
  const address = order.address || "—";
  const items = (Array.isArray(order.items) ? order.items : []).map(item => ({
    name: item.name,
    option: item.option ?? item.color,
    qty: String(item.qty),
    amount: formatDa(item.price * item.qty),
  }));
  const deliveryLabel = order.deliveryMethod === "stopdesk"
    ? "Stopdesk pickup"
    : order.deliveryMethod === "domicile"
      ? "Home delivery"
      : "Delivery";
  const baseUrl = siteUrl.replace(/\/+$/, "");
  const link = baseUrl + "/admin/orders";
  const logo = baseUrl + "/images/deava-logo.png";
  const subtotal = formatDa(order.subtotal);
  const delivery = formatDa(order.delivery);
  const total = formatDa(order.total);
  const subject = `New order #${shortId} — ${total}`;

  const itemLines = items.map(({ name, option, qty, amount }) => {
    const label = option ? ` (${option})` : "";
    return `- ${name}${label} × ${qty} — ${amount}`;
  });

  const text = [
    `New order #${shortId} on Deava Store`,
    "",
    `Customer: ${name}`,
    `Phone: ${phone}`,
    `Wilaya: ${wilaya}`,
    `Address: ${address}`,
    `Delivery: ${deliveryLabel}`,
    "",
    "Items:",
    ...itemLines,
    "",
    `Subtotal: ${subtotal}`,
    `Delivery: ${delivery}`,
    `Total: ${total}`,
    "",
    `Order ID: ${order.id}`,
    `Open admin orders: ${link}`,
  ].join("\n");

  const htmlItems = items.map(({ name, option, qty, amount }) => {
    const label = option ? ` (${escapeHtml(option)})` : "";
    return `<tr>
      <td style="padding:12px 8px 12px 0;border-top:1px solid ${colors.line};overflow-wrap:anywhere">
        <strong>${escapeHtml(name)}</strong><br>
        <span style="font-size:14px;color:${colors.silver}">Qty ${escapeHtml(qty)}${label}</span>
      </td>
      <td align="right" valign="top" style="padding:12px 0;border-top:1px solid ${colors.line};white-space:nowrap">${escapeHtml(amount)}</td>
    </tr>`;
  }).join("\n");

  const html = `<!doctype html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="color-scheme" content="dark">
  <meta name="supported-color-schemes" content="dark">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:${colors.background};color:${colors.bone}">
  <div lang="en" dir="ltr" style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">View the items, delivery details, and total for your latest Deava order.</div>
  <table role="presentation" lang="en" dir="ltr" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.background}" style="background-color:${colors.background};color:${colors.bone};font:16px/1.5 Arial,Helvetica,sans-serif">
    <tr>
      <td align="center" style="padding:24px 12px">
        <!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
          <tr>
            <td align="center" bgcolor="${colors.background}" style="padding:12px 20px 16px;border-bottom:2px solid ${colors.garnet}">
              <img src="${escapeHtml(logo)}" width="140" height="60" alt="Deava" style="display:block;margin:0 auto;color:${colors.bone};font:italic 28px ${serif}">
            </td>
          </tr>
          <tr>
            <td align="center" bgcolor="#2a1018" style="padding:28px 20px 24px;background-color:#2a1018;color:${colors.bone}">
              <p style="margin:0 0 8px;color:${colors.silver};font-size:12px;letter-spacing:2px;text-transform:uppercase">Order #${escapeHtml(shortId)}</p>
              <h1 style="margin:0 0 18px;font:normal 40px/1.1 ${serif}">New order</h1>
              <a href="${escapeHtml(link)}" style="display:inline-block;background-color:${colors.bone};color:#291119;border:1px solid ${colors.bone};border-radius:4px;padding:12px 24px;mso-padding-alt:0;text-decoration:none;font-weight:bold;line-height:20px;mso-text-raise:12px">
                <!--[if mso]><i style="mso-font-width:150%;mso-text-raise:24px" hidden>&emsp;</i><![endif]-->Open admin orders<!--[if mso]><i style="mso-font-width:150%" hidden>&emsp;&#8203;</i><![endif]-->
              </a>
            </td>
          </tr>
          <tr>
            <td bgcolor="${colors.panel}" style="padding:24px 20px;background-color:${colors.panel};color:${colors.bone}">
              <h2 style="${sectionHeading}">Items ordered</h2>
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr style="color:${colors.silver};font-size:13px">
                  <th scope="col" align="left" style="padding:0 8px 8px 0">Item</th>
                  <th scope="col" align="right" style="padding:0 0 8px">Amount</th>
                </tr>
                ${htmlItems}
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-top:1px solid ${colors.line}">
                <tr style="color:${colors.silver}">
                  <td style="padding:12px 8px 4px 0">Subtotal</td>
                  <td align="right" style="padding:12px 0 4px">${escapeHtml(subtotal)}</td>
                </tr>
                <tr style="color:${colors.silver}">
                  <td style="padding:0 8px 12px 0">Delivery</td>
                  <td align="right" style="padding:0 0 12px">${escapeHtml(delivery)}</td>
                </tr>
                <tr bgcolor="${colors.garnet}" style="background-color:${colors.garnet};color:${colors.bone};font:bold 20px/1.25 ${serif}">
                  <td style="padding:12px">Total</td>
                  <td align="right" style="padding:12px">${escapeHtml(total)}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td bgcolor="${colors.panel}" style="padding:20px;border-top:1px solid ${colors.line};background-color:${colors.panel};color:${colors.bone};overflow-wrap:anywhere">
              <h2 style="${sectionHeading}">Customer &amp; delivery</h2>
              <p style="margin:0 0 12px"><strong>${escapeHtml(name)}</strong><br>${escapeHtml(phone)}</p>
              <p style="margin:0"><strong>${escapeHtml(deliveryLabel)}</strong><br>
                <span style="color:${colors.silver}">${escapeHtml(address)}<br>${escapeHtml(wilaya)}</span>
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:16px 12px;color:${colors.muted};font-size:13px;overflow-wrap:anywhere">
              Order ID: ${escapeHtml(order.id)}
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}
