# Storefront stock-text cleanup & product colors — design

2026-12-30

## Intent

Two storefront changes requested by the shop owner:

1. Stop showing scarcity ("Low stock", "only 3 left", stock counts) to shoppers.
2. Let some products offer color choices, selected by the customer and visible to the owner on orders.

Phone push notifications for new orders are explicitly deferred to a later session.

## Goals

- Shoppers never see how few units remain. Only a sold-out product shows "Out of stock" and its Add / Buy buttons stay disabled.
- Admin keeps full stock information (badges, dashboard counts, stock field).
- A product can optionally list colors (name + optional hex swatch), edited in the admin product form.
- Product page shows a color picker; Add to cart / Buy now require a selected color when the product has colors.
- The chosen color is kept through cart, checkout, order record, admin order detail and customer order history.
- Products without colors behave exactly as before.

## Non-goals

- Per-color stock (stock stays a single shared number per product).
- Photos per color.
- Translated color names (color names are free text entered by the admin).
- Push / email notifications (later).
- Migrating the legacy root `index.html`.

## Approaches considered

- **Shared stock vs per-color stock.** Per-color stock would require changing the product stock shape, the checkout transaction, and rewriting the Firestore rules stock contract. Shared stock only adds an optional `color` string on order lines. Chosen: shared stock.
- **Color storage.** A textarea in the admin form ("Name #hex" per line) fits the existing specs textarea pattern and keeps the modal simple, versus a dynamic add/remove row UI. Chosen: textarea parsed by a pure helper with unit tests.
- **Order model with colors.** Cart lines are keyed by product + color; order items are aggregated by product + color. Firestore rules allow the optional `color` key on items and validate the stock decrement against the total ordered quantity per product (so the same product can appear in two color lines in one order within the 4-item cap).

## Design

### 1. Storefront stock text

- `ProductCard`: show only "Out of stock" (translated) when the product is sold out; never "Low stock".
- Product page: remove the stock line except "Out of stock" when sold out (no "In stock", no "Low stock — only X left").
- Checkout stock error: no count, "Not enough stock for {name} — please reduce the quantity." (EN/FR); pre-check aggregates quantities per product across color lines.
- Remove the now-unused `product.onlyLeft` dictionary key.
- Admin stock labels/counts unchanged (`stockLabel`, `stockLevel`).

### 2. Colors

- `Product.colors?: ProductColor[]` where `ProductColor = { name: string; hex?: string }`.
- `frontend/src/lib/colors.ts`: `parseColors(text)` (line format `Name` or `Name #RGB/#RRGGBB`, normalized lowercase hex, max 20 colors, name ≤ 40 chars, rejects duplicates; returns `{ colors, error? }`), `formatColors(colors)` (textarea round-trip), `colorHex(color)` helper.
- `products.ts`: `toProduct` reads `colors`, `productDocument` writes `colors` only when non-empty.
- Admin product form: "Colors" textarea in the details section with placeholder; invalid input shows translated error.
- `CartItem.color?: string`; cart lines keyed by `(productId, color)` via a `cartLineKey` helper; `add(product, qty?, color?)`, `setQty(productId, qty, color?)`, `remove(productId, color?)` keep backward-compatible optional args. Old stored carts without color keep working.
- `ProductCard`: shows small color swatches; when the product has colors the "+" button opens the product page to choose a color instead of adding directly.
- Product page: color buttons (swatch + name, `aria-pressed`); no default selection; Add / Buy disabled until a color is chosen; passes the chosen color to `add`.
- Checkout: cart lines show the chosen color; stepper/remove pass color; pre-check aggregates per product.
- Orders: `OrderItem.color?: string`; `placeOrder` groups cart lines by product + color (4-line cap), stock decrement sums all lines of a product, validates color against the stored product's colors when the product defines colors.
- Admin orders detail and customer orders list show the color next to the item name.
- `firestore.rules`: item keys allow optional `color` (non-empty string ≤ 40 chars); stock check compares against total ordered quantity of that product across all item lines. Rules tests updated: colored item accepted, invalid color rejected, same product two colors with summed decrement accepted, mismatched decrement rejected.

### 3. i18n keys (EN + FR)

`product.outOfStock`, `product.color`, `product.chooseColor`, `product.chooseColorLabel`, `admin.colors`, `admin.colorsPlaceholder`, `admin.colorNameRequired`, `admin.colorNameTooLong`, `admin.colorHexInvalid`, `admin.colorDuplicate`, `admin.colorsTooMany`, `admin.colorsInvalid`, plus removal of `product.onlyLeft` and wording change for `checkout.stockError`.

## Verification

- `npm test`, `npx tsc --noEmit`, `npm run build` in `frontend/`.
- Firestore rules tests via emulator in `backend/` if the emulator is available.
- Update Obsidian session note and sync.
