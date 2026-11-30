# Review: admin product CRUD (feat/admin-product-crud)

Scope reviewed: commits de028b9 (feature) and f28da3e (report) vs base b5abf19.
Reviewed files: `frontend/src/app/admin/products/page.tsx`, `frontend/src/lib/products.ts`,
`frontend/src/lib/products.test.ts`, plus spec, rules and surrounding consumers.

## Verdict 1 — SPEC COMPLIANCE: PASS

- Full CRUD is implemented: create/edit/delete, listing includes inactive products, admin guard retained via `isAdmin(user.uid)`, Storage upload with `getDownloadURL` stored in `imageUrls`.
- Data model matches the spec (name, slug, category, price, optional oldPrice/tag, description, specs[], imageUrls[], stock, active, createdAt/updatedAt); doc id is the slug.
- Prices stay in DA, no changes to delivery threshold/wilayas, no customer cancellation path, no stock re-credit on cancellation, no secrets or credentials added (config still from `NEXT_PUBLIC_FIREBASE_*`), dark gothic class vocabulary preserved.
- Caveat (pre-existing, outside this diff): `backend/firestore.rules` still lets any authenticated user write arbitrary `stock` values on products; it does not enforce the spec's "framed decrement in the same transaction as an order creation" nor block re-credit via client SDK. No cancellation code re-credits stock, but the rule is weaker than the spec's intent. Not introduced or worsened by this mission.

## Verdict 2 — TASK QUALITY: PASS AFTER FIX

Build and tests verified after fixes: `npm run build` (12/12 pages) and `npx vitest run` (2 files, 12 tests) pass.

### Findings fixed (Important)

1. **Silent data loss on slug collision** — `saveProduct` used `setDoc` on `products/{slug}` with no existence check. Creating a product with an already-used slug silently overwrote that product (including its stock), and renaming a product onto another product's slug overwrote it before deleting the edited one. Fixed with a Firestore transaction that reads the target first and throws `A product already uses the slug "..."` when it belongs to a different product; added a pre-upload UI check so an image cannot clobber another product's Storage object before the save is rejected. Tests added for free-slug create, same-slug update, collision rejection and rename.
2. **Non-atomic slug rename** — old implementation wrote the new doc then deleted the old one; a failure in between left duplicate products. Both write and delete now happen in one `runTransaction`.
3. **Unvalidated slug used as doc id and Storage path** — the admin-editable slug was written verbatim into `doc(db(), "products", slug)` and `products/${slug}.jpg`; characters such as `/` or spaces produce an invalid Firestore path or an unusable product URL. Slug is now normalised with the existing `slugify` helper on submit (accent folding, lowercase, hyphenation).

### Remaining concerns (Minor / out of scope)

- Uploaded images are written to a single path per product (`products/<slug>.jpg`). Renaming a slug or deleting a product leaves the old Storage object orphaned; the UI also cannot remove an existing image from `imageUrls`. No functional break (download URLs remain valid), just stale objects/cost.
- Image upload precedes the Firestore write; a later save failure can leave an uploaded object behind. Storage rules are admin-only and the file type relies on the browser `accept` attribute (no server-side size/type check).
- The admin guard is client-side; actual enforcement depends on the existing Firestore/Storage rules. That is the spec's intended design, but the pre-existing stock-update rule gap noted above deserves its own hardening (likely a rules-only follow-up, since Cloud Functions are excluded by the spec).
- `"use client"` was added to `products.ts`; all current importers are client components so it is harmless, but it is unnecessary and would block future server-side use of `formatPrice`.
