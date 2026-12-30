# Storefront Stock Cleanup & Product Colors Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans (native, same session) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remove customer-facing "Low stock" / "only X left" stock texts and add optional product color choices through admin, product page, cart, checkout, orders and Firestore rules.

**Architecture:** Product gains optional `colors: { name, hex? }[]` in Firestore (shared stock). Cart lines are keyed by product + color; order items aggregate by product + color and carry optional `color`. Firestore rules accept the optional color on order items and verify stock decrement against total ordered quantity per product. Storefront shows stock text only for "Out of stock".

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Firebase Firestore, Vitest + Testing Library, Firestore rules unit tests.

**Spec:** `docs/superpowers/specs/2026-12-30-storefront-stock-cleanup-and-colors-design.md`

## Global Constraints

- English is default UI language; every new visible string must exist in both `en` and `fr` dictionaries via `t()`.
- Admin keeps full stock badges/counts; storefront never shows low-stock counts.
- Admin-only fields via existing `saveProduct` / `productDocument`; colors omitted when empty.
- Color names are free text (max 40 chars, max 20 colors); hex optional, normalized lowercase `#rrggbb`.
- Max 4 order lines per order (each color line counts).
- Shared stock per product (no per-color stock, no per-color photos).

## Review Focus

- Shopper adds the same product in two colors and the combined quantity exceeds stock → checkout must block it, not only each line individually.
- Admin removes a color while a shopper still has it in the cart → `placeOrder` rejects with a clear message instead of writing an invalid order.
- Old carts saved in localStorage without `color` still load and checkout normally.
- Color textarea with invalid hex (`#12`), duplicates (`Black` / `black`), or missing name → admin shows a translated error and saves nothing.
- Firestore rules: duplicate product lines with distinct colors allowed only when stock decreases by the sum; bad color type rejected; existing guest/user order contracts unchanged.

---

### Task 1: Color helpers, types & product persistence

**Files:**
- Create: `frontend/src/lib/colors.ts`, `frontend/src/lib/colors.test.ts`
- Modify: `frontend/src/lib/types.ts`, `frontend/src/lib/products.ts`, `frontend/src/lib/products.test.ts`

**Interfaces:**
- Produces: `ProductColor { name: string; hex?: string }`, `Product.colors?: ProductColor[]`, `OrderItem.color?: string`, `CartItem.color?: string`.
- Produces: `parseColors(text: string): { colors: ProductColor[]; error?: ColorParseError }`, `formatColors(colors?: ProductColor[]): string`, `readColors(value: unknown): ProductColor[] | undefined`, `normalizeHex(raw: string): string | null`, `ColorParseError = "nameRequired" | "nameTooLong" | "hexInvalid" | "duplicate" | "tooMany"`.

- [ ] **Step 1:** Write `colors.test.ts` covering formatting/parsing round-trip, hex shorthand expansion, invalid hex, missing name, too-long name, case-insensitive duplicate, >20 colors, `readColors` filtering junk.
- [ ] **Step 2:** Run `npx vitest run src/lib/colors.test.ts` → fails (module missing).
- [ ] **Step 3:** Implement `colors.ts`, add types in `types.ts`, wire `toProduct`/`productDocument` in `products.ts`.
- [ ] **Step 4:** Add `productDocument` colors tests in `products.test.ts`; run tests → pass.
- [ ] **Step 5:** Commit.

### Task 2: Storefront stock text cleanup

**Files:**
- Modify: `frontend/src/lib/i18n.ts`, `frontend/src/lib/i18n.test.ts`, `frontend/src/components/ProductCard.tsx`, `frontend/src/app/product/[slug]/page.tsx`, `frontend/src/app/checkout/page.tsx`
- Modify: `frontend/src/components/ProductCard.dom.test.tsx`, `frontend/src/app/product/buy-now.dom.test.tsx`

**Interfaces:**
- i18n: remove `product.onlyLeft`; add `product.outOfStock`, `product.color`, `product.chooseColor`, `product.chooseColorLabel`; `checkout.stockError` drops `{stock}`.

- [ ] **Step 1:** Update tests: product page with stock 3 shows no "Low stock"/"left"/"In stock"; sold out shows "Out of stock"; card sold out shows "Out of stock" and low stock shows neither; i18n test no longer expects count in `stockError`.
- [ ] **Step 2:** Run tests → fail.
- [ ] **Step 3:** Update ProductCard (remove low-stock text, translate Out of stock), product page (stock line only when out), checkout pre-check aggregated per product and error without count, i18n EN/FR dictionary.
- [ ] **Step 4:** Run `npx vitest run src/components/ProductCard.dom.test.tsx src/app/product/buy-now.dom.test.tsx src/lib/i18n.test.ts` → pass.
- [ ] **Step 5:** Commit.

### Task 3: Cart, product page, checkout & orders with colors

**Files:**
- Modify: `frontend/src/context/CartContext.tsx`, `frontend/src/lib/orders.ts`, `frontend/src/components/ProductCard.tsx`, `frontend/src/app/product/[slug]/page.tsx`, `frontend/src/app/checkout/page.tsx`, `frontend/src/app/admin/products/page.tsx`, `frontend/src/app/admin/orders/page.tsx`, `frontend/src/app/orders/page.tsx`, `frontend/src/app/globals.css`, `frontend/src/lib/i18n.ts`
- Test: `frontend/src/context/CartContext.dom.test.tsx`, `frontend/src/lib/orders.transaction.test.ts`, `frontend/src/app/checkout/page.dom.test.tsx`, `frontend/src/app/product/buy-now.dom.test.tsx`, `frontend/src/app/admin/products/page.fr.test.tsx` (optional new admin test)

**Interfaces:**
- `CartCtx.add(product, qty?, color?)`, `setQty(productId, qty, color?)`, `remove(productId, color?)`, `cartLineKey(item): string`.
- `placeOrder` groups lines by `productId + color`, validates colors against stored product colors, order items include optional `color`, one stock decrement per product with summed qty.

- [ ] **Step 1:** Write failing tests: CartContext separate color lines + merge same color + legacy cart; product page colored add/buy requires selection and passes color; checkout shows color and calls setQty/remove with color, aggregates stock across colors; `placeOrder` colored lines and rejects unknown color.
- [ ] **Step 2:** Run tests → fail.
- [ ] **Step 3:** Implement CartContext, ProductCard swatches + route-to-product when colored, product page color picker, checkout display/aggregation, orders grouping/validation, admin product colors textarea + parse errors, admin/customer order color display, CSS.
- [ ] **Step 4:** Run full `npm test`, `npx tsc --noEmit`, `npm run build` → pass.
- [ ] **Step 5:** Commit.

### Task 4: Firestore rules & rules tests

**Files:**
- Modify: `backend/firestore.rules`, `backend/tests/rules.test.mjs`

**Interfaces:**
- `validItem` allows optional `color` non-empty string ≤ 40 chars.
- `stockOkAt` compares `getAfter(...).stock == get(...).stock - orderedQty(items, productId)`.

- [ ] **Step 1:** Update rules tests: colored item accepted; invalid color rejected; same product two colors with summed decrement accepted; duplicate lines with mismatched decrement rejected.
- [ ] **Step 2:** Update `firestore.rules`; run rules tests via emulator if available (`npm run test:rules` in `backend/`).
- [ ] **Step 3:** Verify expression budget holds; fix if emulator reports rule evaluation errors.
- [ ] **Step 4:** Commit and push; update Obsidian session note + description; final report.
