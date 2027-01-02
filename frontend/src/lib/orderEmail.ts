import { join } from "node:path";
import type { Order } from "./types";

export interface OrderEmail {
  subject: string;
  text: string;
  html: string;
  attachments: { filename: string; path: string; cid: string }[];
}

const colors = {
  background: "#0b090c",
  logoBackground: "#050406",
  panel: "#171016",
  header: "#2a1018",
  accent: "#6c3a4b", // The storefront's “Shop tonight's drop” button.
  line: "#382731",
  bone: "#fbf9f6",
  muted: "#a3929b",
  silver: "#dfd2d7",
};
const serif = "Georgia, 'Times New Roman', serif";
const sectionHeading = `margin:0 0 12px;font:normal 23px/1.25 ${serif};color:${colors.bone}`;
const logo = {
  filename: "deava-logo.png",
  path: join(process.cwd(), "public", "images", "deava-logo.png"),
  cid: "deava-logo@deava.store",
};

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

// Gmail on iOS can invert solid colors. A solid gradient holds the background,
// and the Gmail-only blend layers restore light text over that background.
// https://www.hteumeuleu.com/2021/fixing-gmail-dark-mode-css-blend-modes/
function darkBackground(color: string): string {
  return `background-color:${color};background-image:linear-gradient(${color},${color})`;
}

function darkText(escapedMarkup: string): string {
  return `<span class="gmail-screen"><span class="gmail-difference">${escapedMarkup}</span></span>`;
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
        <strong>${darkText(escapeHtml(name))}</strong><br>
        <span style="font-size:14px;color:${colors.silver}">${darkText(`Qty ${escapeHtml(qty)}${label}`)}</span>
      </td>
      <td align="right" valign="top" style="padding:12px 0;border-top:1px solid ${colors.line};white-space:nowrap">${darkText(escapeHtml(amount))}</td>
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
  <style>
    u + .email-body .gmail-screen { display:inline-block; background:#000; mix-blend-mode:screen; }
    u + .email-body .gmail-difference { display:inline-block; background:#000; color:#fff; mix-blend-mode:difference; }
  </style>
</head>
<body class="email-body" bgcolor="${colors.background}" style="margin:0;padding:0;${darkBackground(colors.background)};color:${colors.bone};color-scheme:dark">
  <div lang="en" dir="ltr" style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">View the items, delivery details, and total for your latest Deava order.</div>
  <table role="presentation" lang="en" dir="ltr" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.background}" style="${darkBackground(colors.background)};color:${colors.bone};font:16px/1.5 Arial,Helvetica,sans-serif">
    <tr>
      <td align="center" style="padding:24px 12px">
        <!--[if mso]><table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">
          <tr>
            <td align="center" bgcolor="${colors.logoBackground}" style="padding:16px 20px 18px;${darkBackground(colors.logoBackground)};border-bottom:2px solid ${colors.accent}">
              <img src="cid:${logo.cid}" width="200" height="86" alt="Deava" style="display:block;margin:0 auto;max-width:100%;height:auto;color:${colors.bone};font:italic 32px ${serif}">
            </td>
          </tr>
          <tr>
            <td align="center" bgcolor="${colors.header}" style="padding:28px 20px 24px;${darkBackground(colors.header)};color:${colors.bone}">
              <p style="margin:0 0 8px;color:${colors.silver};font-size:12px;letter-spacing:2px;text-transform:uppercase">${darkText(`Order #${escapeHtml(shortId)}`)}</p>
              <h1 style="margin:0 0 18px;font:normal 40px/1.1 ${serif}">${darkText("New order")}</h1>
              <a href="${escapeHtml(link)}" style="display:inline-block;${darkBackground(colors.accent)};color:${colors.bone};border:1px solid ${colors.accent};border-radius:4px;padding:12px 24px;mso-padding-alt:0;text-decoration:none;font-weight:bold;line-height:20px;mso-text-raise:12px">
                <!--[if mso]><i style="mso-font-width:150%;mso-text-raise:24px" hidden>&emsp;</i><![endif]-->${darkText("Open admin orders")}<!--[if mso]><i style="mso-font-width:150%" hidden>&emsp;&#8203;</i><![endif]-->
              </a>
            </td>
          </tr>
          <tr>
            <td bgcolor="${colors.panel}" style="padding:24px 20px;${darkBackground(colors.panel)};color:${colors.bone}">
              <h2 style="${sectionHeading}">${darkText("Items ordered")}</h2>
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr style="color:${colors.silver};font-size:13px">
                  <th scope="col" align="left" style="padding:0 8px 8px 0">${darkText("Item")}</th>
                  <th scope="col" align="right" style="padding:0 0 8px">${darkText("Amount")}</th>
                </tr>
                ${htmlItems}
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-top:8px;border-top:1px solid ${colors.line}">
                <tr style="color:${colors.silver}">
                  <td style="padding:12px 8px 4px 0">${darkText("Subtotal")}</td>
                  <td align="right" style="padding:12px 0 4px">${darkText(escapeHtml(subtotal))}</td>
                </tr>
                <tr style="color:${colors.silver}">
                  <td style="padding:0 8px 12px 0">${darkText("Delivery")}</td>
                  <td align="right" style="padding:0 0 12px">${darkText(escapeHtml(delivery))}</td>
                </tr>
                <tr style="color:${colors.bone};font:bold 20px/1.25 ${serif}">
                  <td bgcolor="${colors.accent}" style="padding:12px;${darkBackground(colors.accent)}">${darkText("Total")}</td>
                  <td align="right" bgcolor="${colors.accent}" style="padding:12px;${darkBackground(colors.accent)}">${darkText(escapeHtml(total))}</td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td bgcolor="${colors.panel}" style="padding:20px;border-top:1px solid ${colors.line};${darkBackground(colors.panel)};color:${colors.bone};overflow-wrap:anywhere">
              <h2 style="${sectionHeading}">${darkText("Customer &amp; delivery")}</h2>
              <p style="margin:0 0 12px"><strong>${darkText(escapeHtml(name))}</strong><br>${darkText(escapeHtml(phone))}</p>
              <p style="margin:0"><strong>${darkText(escapeHtml(deliveryLabel))}</strong><br>
                <span style="color:${colors.silver}">${darkText(`${escapeHtml(address)}<br>${escapeHtml(wilaya)}`)}</span>
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:16px 12px;color:${colors.muted};font-size:13px;overflow-wrap:anywhere">
              ${darkText(`Order ID: ${escapeHtml(order.id)}`)}
            </td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html, attachments: [logo] };
}
