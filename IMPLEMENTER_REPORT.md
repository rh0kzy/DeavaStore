# Implementer report — backend rules & stock validation

## Status

SUCCESS. All requested changes are implemented on branch test/backend-rules.
The required build and test commands both pass, and the branch is pushed.

## Commit

- Implementation commit: 81d5834e048671bc10b6afbf5a3204582c42a1b6
  Message: test: harden Firebase rules and test cart stock validation
  (includes backend/README.md, backend/firestore.rules, backend/storage.rules,
  frontend/src/lib/orders.ts, frontend/src/lib/orders.test.ts)
- This report is added in a follow-up docs commit so it can reference the real
  implementation SHA.

## Test results

Command: `cd frontend && npm run build && npx vitest run` — exit code 0.

- next build: compiled successfully, type checks passed, 12/12 static pages generated.
- vitest: 2 test files passed, 10 tests passed total
  (src/lib/cart.test.ts: 4; src/lib/orders.test.ts: 6).
  New validateCartStock tests cover empty cart, sufficient stock, insufficient
  stock, two items with only the second short, missing product, and negative stock.

## Concerns

- Rules were reviewed manually but not executed against the Firebase emulator;
  @firebase/rules-unit-testing is not installed in this repo. A live rules
  test suite would be the natural follow-up.
- The non-admin product update enforces stock <= current stock (no increase),
  so an unchanged-stock no-op update is still allowed. Change to < if a strict
  decrement-only policy is required.
- Rules cannot tie a shopper's stock decrement to the order contents; the
  authoritative anti-oversell guarantee relies on the client transaction plus
  the rules' decrement constraint. A Cloud Function (Blaze tier) would be needed
  for full server-side enforcement.
- CartContext merges by product id, but a caller passing duplicate ids to
  validateCartStock/placeOrder could still decrement the same product twice;
  this matches the previous implementation's behavior.
