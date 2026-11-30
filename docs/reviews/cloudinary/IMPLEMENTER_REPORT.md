# Implementer report — Cloudinary signed product image uploads

## Status

Complete on branch `feat/cloudinary-upload`. Firebase Storage uploads in the admin products page were replaced with signed Cloudinary uploads. Build and all tests pass.

## Changes

- Added `frontend/src/lib/cloudinary.ts`: pure `signCloudinaryUpload(params, secret)` using `node:crypto` SHA1 over sorted `key=value` pairs plus the secret.
- Added `frontend/src/app/api/cloudinary/sign/route.ts`: reads the three server-only `CLOUDINARY_*` vars, returns 500 on missing config, signs `{ timestamp, folder: "deavastore/products" }`, returns cloud name, API key, timestamp, signature and folder — never the secret.
- Updated `frontend/src/app/admin/products/page.tsx`: removed `firebase/storage` and `storage()` usage; signs via the new route, posts multipart `file`/`api_key`/`timestamp`/`signature`/`folder` to Cloudinary, stores `secure_url` in `imageUrls`, surfaces clear errors. Admin guard, Firestore transactions, slug normalization and UI/CSS are unchanged apart from the image-input label now naming Cloudinary.
- Removed the now-unused `storage()` helper from `frontend/src/lib/firebase.ts`.
- Added `frontend/src/lib/cloudinary.test.ts` (3 tests with a fixed secret: known signature, changed param, input-order independence).
- Documented the Cloudinary variables in `frontend/.env.example` and `frontend/README.md`, including that Firebase Storage is no longer used.

## Commit

`8c057bb6cc272e85f9571425de0c5dab9e490d76` (implementation commit; this report is recorded in a follow-up docs commit so it can name the implementation SHA without a self-reference).

## Tests

- `npm run build`: passed (Next.js 15.5.29, 13 static pages, `/api/cloudinary/sign` dynamic).
- `npx vitest run`: 5 files, 29 tests passed (3 new Cloudinary tests).

## Concerns

- The signing route is not admin-authenticated; any visitor can request a signature scoped to `deavastore/products`. Add an `isAdmin`/session check if abuse becomes a concern.
- Existing products may still hold Firebase Storage URLs in `imageUrls`; those legacy images are not migrated and the blocked bucket may no longer serve them.
- The client-side `accept` attribute is the only file-type restriction; the signed upload itself does not enforce type or size server-side.
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` is documented as an optional public copy of the cloud name but is not consumed directly — the sign route supplies the cloud name to the uploader.
