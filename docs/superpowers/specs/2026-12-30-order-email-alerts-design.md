# New-order email alerts — design

2026-12-30

## Intent

Email the store owner's personal mailbox whenever a customer places a new order on Deava Store.

## Design

- `frontend/src/lib/orderNotify.ts`: best-effort client helper posting `{ orderId }` to `/api/orders/notify` with an 8s timeout; failures never affect the order confirmation. Called from checkout right after `placeOrder`.
- `frontend/src/app/api/orders/notify/route.ts` (Node runtime):
  - Validates order id format, requires env config (`FIREBASE_SERVICE_ACCOUNT`, `SMTP_USER`, `SMTP_PASS`, `ORDER_NOTIFY_TO`, optional SMTP overrides). Returns 400/404/503/502 appropriately.
  - Uses Firebase Admin SDK to read `orders/{id}` and atomically reserve a `notifiedAt` field in a transaction (one email per order; release marker on SMTP failure for retry).
  - Sends the email with `nodemailer` via Gmail SMTP (`smtp.gmail.com:465`, app password) using `buildOrderNotificationEmail` (`lib/orderEmail.ts`): subject `New order #{short} — {total}`, customer, phone, wilaya/address, delivery method, items (with color), subtotal/delivery/total, order id and admin link.
- Vercel Production env configured: `SMTP_USER=deavacontact@gmail.com`, `SMTP_PASS` (Gmail app password, secret), `ORDER_NOTIFY_TO=asmader064@gmail.com`, `FIREBASE_SERVICE_ACCOUNT` (service account key for project `will-bc33c`, secret). Secrets are never committed.
- No Firestore rules change: the server-side Admin SDK bypasses rules to add `notifiedAt`; order create shape unchanged.

## Verification

- New tests: `orderEmail.test.ts`, `orderNotify.test.ts`, `notify/route.test.ts`, checkout integration test; full Vitest suite, `tsc --noEmit`, `next build`.
- Real SMTP auth verified and a test email delivered to the owner mailbox; service account verified reading Firestore.
