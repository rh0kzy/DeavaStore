# Review report — hardened Firebase rules, pure stock validation, vitest tests

Scope: commits 81d5834 (implementation) and fee4f22 (implementer report) on
`test/backend-rules`, reviewed against
`docs/superpowers/specs/2026-11-30-deava-backend-firebase-design.md` and the
binding global constraints.

## Verdicts

- **SPEC COMPLIANCE — PASS after fixes.** The change delivers hardened
  Firestore/Storage rules, a pure `validateCartStock` helper extracted from
  `placeOrder`, and vitest coverage. Customer-cannot-cancel, admin-only status
  changes, no stock re-credit, DA prices / 8,000 DA free delivery / 600 DA fee,
  the 8 wilayas, env-var-only Firebase config, and the visual model are all
  respected. One spec violation (zero-quantity stock writes) was fixed in
  e287bf2.
- **TASK QUALITY — PASS after fixes.** Two Important findings were fixed in
  e287bf2. Remaining items are accepted Spark-tier limitations or optional
  follow-ups, not blockers.

## Findings

### Important — spec violation: non-strict stock comparison (fixed)
`backend/firestore.rules` allowed a non-admin to write `stock <= current stock`,
so a no-op write (quantity 0) was permitted. The spec requires a strictly
decrementing write with `quantité > 0`. Changed to
`request.resource.data.stock < resource.data.stock`; other guards (affected
keys limited to `stock`, resulting stock >= 0) were already correct. README
updated to match.

### Important — duplicate product ids could under-decrement stock (fixed)
`validateCartStock` and `placeOrder` keyed stock by product id but validated
and decremented each cart line independently. A cart containing the same product
id twice (e.g. from tampered localStorage) could pass validation against the
full stock for each line, then write two absolute stock values from the same
baseline — last write wins, so the total decrement was only the last line's
quantity while the order contained both lines: an oversell path. `placeOrder`
now reads each distinct product once, `quantitiesByProduct` sums quantities per
id for both validation and the single decrement per product. Tests added for
duplicate-id aggregation.

### Minor — invalid quantities produced obscure failures (fixed)
`validateCartStock` now rejects zero, negative, fractional, NaN and undefined
quantities before a transaction reaches rules. This enforces the spec's
`quantité > 0` client-side and gives a clear error. Non-numeric stock values
(NaN, strings) already had a guard and now have explicit test coverage.

### Info — checks that passed
- Storage catch-all deny is documentation only; rules are OR-evaluated, so
  `products/*` public read / admin write still works.
- `firestore.exists` for the admin-doc check in storage rules is valid and
  clearer than the old `get().data != null`.
- No client path can write `admins/{uid}`; the UI offers status changes only on
  the admin page, and `setOrderStatus` never re-credits stock.
- `frontend/.env.example` has empty values and no `serviceAccount.json` or
  Firebase credentials are tracked; `.gitignore` covers `.env*` and the
  service account.
- Rules preserve the public catalogue read and owner-only order reads; the
  transaction shape matches the spec's intended path.

## Fixes made

Commit e287bf2b849a85fe024d01a53c113e64e2e5f44b —
`fix: enforce strict stock decrement and aggregate duplicate cart lines`:
- `backend/firestore.rules`: strict `<` for shopper stock writes.
- `backend/README.md`: document strict decrement and per-product aggregation.
- `frontend/src/lib/orders.ts`: `quantitiesByProduct` helper, quantity
  validation, deduplicated product reads and one decrement per product id.
- `frontend/src/lib/orders.test.ts`: 3 new tests (duplicate ids, invalid
  quantities, non-numeric stock).

Verification after fixes: `cd frontend && npm run build && npx vitest run` —
exit 0; 13/13 tests pass (cart 4, orders 9), build and type-check clean.

## Remaining concerns

- Rules are manually reviewed but not exercised against the Firebase emulator;
  `@firebase/rules-unit-testing` is not installed. A live rules suite is the
  natural follow-up.
- Per the spec's Spark-tier decision, rules cannot tie a shopper's decrement to
  an order document or quantity, so any authenticated user can decrement any
  product's stock by calling Firestore directly (bounded by strict decrement,
  >= 0). Full server-side anti-oversell needs Cloud Functions / Blaze.
- Order creation rules validate only `customerId` and `status`; a client can
  write arbitrary `items`, `subtotal` and `total` for its own order. Low
  impact in the current cash-on-delivery model, but worth tightening if orders
  become billing data.
- The implementer report's note about the old `<=` no-op behavior is now stale;
  it was intentionally fixed as a spec violation.
