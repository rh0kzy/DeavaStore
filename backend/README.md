# DeavaStore backend — Firebase rules

The Next.js app in `../frontend` talks to Firestore, Firebase Auth and Storage
directly from the client, so all authorization lives in these rules — never
trust UI checks. The store uses the Spark plan: no Cloud Functions and no
billing, so the rules are the **only** server-side authority.

## Files

- `firebase.json` — points the Firebase CLI at the rules and composite indexes.
- `firestore.rules` — authorization + server-side validation for products,
  users, admins and orders (including guest checkout).
- `firestore.indexes.json` — explicit composite-index declarations (currently
  empty: the queries are single-field equality, covered by automatic indexes).
- `tests/rules.test.mjs` — emulator tests of the guest-checkout rules (29 cases).
- `storage.rules` — product images in `products/*`.
- `seed.mjs` — idempotent one-off catalogue import (Admin SDK).
- `translate-products.mjs` — idempotent migration that adds the French
  product display fields to the 10 existing Firestore products (Admin SDK).

## Firestore contract

| Collection | Read | Create | Update | Delete |
| --- | --- | --- | --- | --- |
| `products/{id}` | anyone | admins only | admins: any field; shoppers: stock decrease tied to a new order in the same transaction | admins only |
| `users/{uid}` | owner or admin | owner or admin | owner or admin | owner or admin |
| `admins/{uid}` | owner only | nobody | nobody | nobody |
| `orders/{id}` | admins only (or owner for own order) | admins, or guests under the full validation below | admins only | admins only |

### Guest checkout (atomic transaction)

`placeOrder()` in `frontend/src/lib/orders.ts` performs one transaction:

1. Re-reads each distinct product from Firestore (ignoring cart prices).
2. Validates quantities against real stock and aggregates duplicate cart lines.
3. Writes the order with `customerId: "guest"`, `status: "pending"`,
   server-derived item names/prices, subtotal, delivery and total.
4. Decrements each product's `stock` and writes `stockOrderId: <order id>`.

The rules re-derive all of this server-side:

- `customerId == 'guest'`, `status == 'pending'`, exact allowed field set.
- `customer.name` non-empty, `customer.phone` matches `0[5-7][0-9]{8}`,
  `address` non-empty, wilaya is served, `deliveryMethod` is `domicile` or
  `stopdesk`, and the fee comes from the rules-side tariff map (mirrors
  `frontend/src/lib/delivery.ts`).
- Each item references an existing product; its `price` and `name` equal the
  stored product, quantities are integers in 1..100, and an optional `option`
  string is 1..60 characters. Firestore rules have no `map`/`all`/`sum` list
  operators, so validation is unrolled over fixed indexes 0..3: **an order
  holds at most 4 lines, each option choice counting as one** (enforced in
  `placeOrder()` too). The same product may appear on several lines when the
  options differ.
- `subtotal == sum(stored price × qty)`, `delivery == tariff`,
  `total == subtotal + delivery`.
- Every ordered product's post-transaction stock (`getAfter`) equals old stock
  minus the total ordered quantity for that product (summed across all of its
  option lines), and its `stockOrderId` equals the order being created.
- A product stock write by a shopper only passes if `stockOrderId` points to an
  order created in **this** transaction (`createdAt == request.time`) whose
  items include that product and whose quantity matches the decrease. An
  arbitrary decrease with no such order is denied.

Consequences: customers cannot read orders (they see a confirmation in the
checkout UI instead), cannot cancel or delete (status changes and deletes are
admin-only), and a client cannot manufacture a discount, skip the delivery fee,
or take free stock. Deleting an order from the admin panel runs an admin-only
transaction that removes the order and restores each ordered quantity to its
product stock (clearing `stockOrderId`); the admin dashboard and orders list
use live listeners so totals, pending count, revenue and stock badges update
immediately. The server-side
`/api/orders/notify` route (Admin SDK, bypassing rules) adds a `notifiedAt`
field after emailing the owner about a new order; the order create shape itself
is unchanged.

Admin stock changes are unrestricted (`isAdmin()`); `stockOrderId` is cleared
by an ordinary admin product write, which resets the whole document.

### Storage

`products/*` is publicly readable (photos are shown to anonymous visitors) and
writable only by admins, checked against `admins/{uid}`. Everything else is
denied by default. Cloudinary uploads are authorized separately by the
`/api/cloudinary/sign` route, which verifies the caller's Firebase ID token
and admin record before signing.

## Deploy

```sh
cd backend
npm install                 # includes firebase-tools for the scripts below
firebase login
firebase use --add          # select the DeavaStore project; .firebaserc is gitignored
npm run deploy:rules        # firestore.rules + storage.rules
npm run deploy:indexes      # firestore.indexes.json
```

Validate locally before deploying:

```sh
npm run emulators           # Firestore + Storage emulator
npm run test:rules          # runs tests/rules.test.mjs inside emulators:exec
cd ../frontend && npm test && npm run build
```

## French product data

The UI falls back to the English fields when a French variant is missing, so
the store works before migration. To actually see French product names,
descriptions, specs and tags, the Firestore products need `nameFr`,
`descriptionFr`, `specsFr` and `tagFr`.

`seed.mjs` writes those fields for newly created products. **It is idempotent:
products that already exist are skipped**, so it cannot translate a live
catalogue. Run the dedicated migration once, with the same credentials as the
seed (service account file or `GOOGLE_APPLICATION_CREDENTIALS`):

```sh
cd backend
GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json \
  FIREBASE_PROJECT_ID=<project> node translate-products.mjs
```

It only writes the four `*Fr` fields (plus `updatedAt`); prices, stock, names,
categories and all other fields are never modified. It is safe to re-run. Like
`config/delivery`, this is a **user-side blocking step**: without running it,
French visitors keep seeing the English product data.

## Known limitations

- Carrier prices live in `config/delivery` (seeded by `seed.mjs`, admin-only
  writes) and are mirrored in `frontend/src/lib/delivery.ts` for display;
  both must be updated together when tariffs change.
- There is no payment gateway (cash on delivery only), no automated WhatsApp
  notification, no order-number field and no status-change audit trail.
- `getMyOrders(uid)` remains in the client API for compatibility but returns
  nothing for guests: orders are admin-readable only by design.
