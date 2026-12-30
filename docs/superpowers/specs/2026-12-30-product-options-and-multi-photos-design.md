# Product options (with photos) & multiple product photos — design

2026-12-30

## Intent

1. Replace the temporary color-palette feature with **Options**: the admin adds 1–5 options per product, each with a name and its own photo. An option can be a color, size, type, etc.
2. Allow multiple photos for one product; customers can browse them in a gallery on the product page.

## Design

### Options
- `Product.options?: { name: string; imageUrl: string }[]` (max 5, `MAX_PRODUCT_OPTIONS`), stored in Firestore via `productDocument`; read defensively by `lib/options.ts` (`readOptions`).
- Admin product form: "Options (optional)" section with rows (Option 1…5), each with a name input, a photo upload (Cloudinary, reusing `uploadToCloudinary`), preview and Remove; "Add option" button until max 5. Validation: name required, names unique, photo required per option, max 5 (EN/FR messages).
- Product page: option selector with thumbnail + name; choosing an option switches the main photo to that option's photo; Add to cart / Buy now require an option when the product has options. Cart/orders store the option name on the line (`CartItem.option`, `OrderItem.option`), grouped per product + option; Firestore rules accept optional `option` string 1..60 (rules deployed).
- Product cards show option thumbnails; the quick "+" opens the product page to choose.
- Legacy `colors` field is no longer read; old orders with a `color` field still display it as fallback in admin/email.
- Removed `lib/colors.ts` + palette UI/tests, color picker CSS and color i18n keys.

### Multiple product photos
- `productImageUrls(product)` returns all stored photos or the single local fallback; `productImageUrl` = first.
- Admin product form: file input now accepts multiple files; selected files listed with remove buttons; existing photos shown as thumbnails with main-photo badge and remove buttons; new uploads append URLs; up to 8 photos per product (`MAX_PRODUCT_IMAGES`).
- Product page: thumbnail gallery under the main photo (buttons with `aria-pressed`, localized labels); clicking switches main photo; hidden for single-photo products.

## Verification

- New tests: `options.test.ts`, `productImages.test.ts` (multiple URLs), `gallery.dom.test.tsx` (gallery + options), `admin/products/page.options.dom.test.tsx`, `admin/products/page.images.dom.test.tsx`; updated cart/checkout/orders/email/ProductCard/buy-now/i18n tests.
- 192 frontend tests pass, `tsc --noEmit`, `next build`; 29 Firestore rules tests pass; rules deployed to `will-bc33c`.
