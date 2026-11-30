# DeavaStore backend — Firebase rules

This folder holds the Firebase configuration for the store. The Next.js app in
../frontend talks to Firestore, Firebase Auth and Storage directly from the
client, so all authorization lives in these rules — never trust UI checks.

## Files

- firebase.json — points the Firebase CLI at the two rule files below.
- firestore.rules — authorization for products, users, admins, orders.
- storage.rules — authorization for product images in products/*.
- seed.mjs — one-off catalogue import using the Firebase Admin SDK (service
  credentials are read from the environment, never committed).

## Rule intent

### Firestore

| Collection | Read | Create / delete | Update |
| --- | --- | --- | --- |
| products/{id} | anyone (public catalogue) | admins only | admins: any fields; authenticated shoppers: stock only, strictly decreasing and resulting stock >= 0 |
| users/{uid} | owner or admin | owner or admin | owner or admin |
| admins/{uid} | owner only | nobody | nobody |
| orders/{id} | owner (customerId == uid) or admin | authenticated user, customerId == request.auth.uid, status == 'pending' | admins only |

The shopper stock decrement exists solely to support the atomic order
transaction in frontend/src/lib/orders.ts: one transaction reads each distinct
product, validates the cart with the pure validateCartStock helper (quantities
are summed per product id, so duplicate cart lines are counted once), writes the
pending order, then reduces each product's stock once. A client cannot increase
stock, make a no-op update, edit prices, or touch any other product field.

Because only admins can update an order, a customer cannot cancel a pending
order; the admin is the only actor that may move an order to cancelled (or
any other status). Admin status is granted by the mere presence of admins/{uid},
bootstrapped out of band in the Firebase console/MCP — the rules make that
collection unwritable from clients.

### Storage

products/* is publicly readable (product photos are shown to anonymous
visitors) and writable only by admins, where admin status is checked against the
Firestore admins/{uid} document. All other paths are denied by default.

## Deploying with the Firebase CLI

Prerequisites: a Firebase project (e.g. deavastore) with Firestore, Auth and
Storage enabled, and the Firebase CLI (npm i -g firebase-tools or
npx firebase-tools@latest).

~~~sh
cd backend
firebase login
firebase use --add          # select the DeavaStore project; writes .firebaserc (do not commit secrets)
firebase deploy --only firestore:rules,storage
~~~

Equivalent separate commands:

~~~sh
firebase deploy --only firestore:rules
firebase deploy --only storage
~~~

Before deploying, lint/validate locally:

~~~sh
firebase emulators:start --only firestore,storage
# in another terminal, run the frontend unit tests
cd ../frontend && npx vitest run
~~~

Rules are OR-evaluated: at least one matching allow must pass, so the
catch-all deny in storage.rules documents the default rather than overriding
the product allow rules. Deploying rules is instantaneous; there is no need to
redeploy the Next.js app on Vercel unless the frontend code changes.

## Known limitations

- Spark tier is in use: no Cloud Functions. Per-item stock checks are enforced
  in a transaction and in the rules, but a fully authoritative anti-oversell
  guard would need a function on the Blaze tier.
- Stock updates by a shopper are not verified against the order contents by the
  rules themselves (that would require reading the order inside the product
  rule); the client transaction is the intended path.
