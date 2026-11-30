# Review report — Cloudinary signed product image uploads

Branch: `feat/cloudinary-upload`
Reviewed commits: `8c057bb` (implementation), `f0ecef7` (report)
Fix commit: `11a6f48239f18ab1aa7851bc8a9b91f27281bf50`

## Findings

### F1 — Important (fixed): the signing endpoint was unauthenticated

`POST /api/cloudinary/sign` minted a server-signed, folder-scoped Cloudinary upload
authorization for **any** caller, including anonymous visitors. Uploading into the
`deavastore/products` folder is an admin capability; the global constraint requires
admin actions to be admin-only. A non-admin could obtain signatures and push arbitrary
assets into the products folder (quota/storage abuse, orphaned assets). The
implementer had already flagged this in their report's Concerns. Firestore rules still
blocked non-admin *product writes*, but not the upload capability itself.

Fix: the route now requires `Authorization: Bearer <Firebase ID token>` from the signed-in
admin, verifies it with Firebase Auth `accounts:lookup` (public web API key, no new
secret), then reads `admins/{uid}` through the Firestore REST API with the same ID
token (rules allow a user to read only their own admin record). Only an explicit 200
yields a signature. Anonymous/invalid → 401, non-admin → 403, upstream failure → 502
(fail closed). The client now sends `user.getIdToken()` on the signing request. No
Admin SDK, service-account credential, or Cloud Function was added (Spark constraint
respected).

### F2 — Minor (not fixed): legacy Firebase Storage remnants

`backend/seed.mjs` still uploads seed images to Firebase Storage via
`firebase-admin/storage`, `frontend/src/lib/firebase.ts` still carries a `storageBucket`
config field, and `.env.example` still lists `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`.
None of these affect the admin products page (all `firebase/storage` imports are gone
from `frontend/src`), but the seed script would create new Storage URLs and may fail if
the bucket is blocked. Out of scope of this mission; recommend a follow-up to migrate
the seed script to Cloudinary and drop the bucket config.

### F3 — Minor (not fixed): no server-enforced file type/size

The signed params cover only `timestamp` and `folder`; the `accept` attribute is
advisory and client-controlled. Now that only verified admins can obtain a signature,
the abuse surface is an admin uploading a large/invalid file. Cloudinary's own
`allowed_formats`/`resource_type` limits could be added later if desired.

### F4 — Info (not fixed): unused public env var

`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` is documented but never read; the sign route
returns the cloud name. Harmless documentation noise.

### F5 — Info (not fixed): legacy product image URLs

Existing products may still reference Firebase Storage URLs; these are not migrated
and may no longer render if the bucket is blocked. Operational concern, not a code
defect in this diff.

## Positive findings / checks performed

- The API secret is read only in the server route and used solely to compute the
  SHA1 signature. It is never returned in JSON; the server-only helper imports
  `node:crypto` and is not imported by any client component. A grep of
  `frontend/.next/static` found no secret references.
- Signature algorithm is correct (sorted `key=value` pairs + secret, SHA1 hex). Both
  test vectors were independently recomputed and match.
- All `firebase/storage`, `getStorage`, `uploadBytes`, `getDownloadURL` and `storage()`
  usages are removed from `frontend/src`. Firestore imports remain intentionally.
- Client stores `secure_url` from Cloudinary in `imageUrls`; error paths for signing
  and uploading are handled; admin page guard, transactions, slug validation,
  DA pricing, 8 wilayas, order-status rules and dark styling are untouched.
- No secrets committed; only env-var names appear in tracked files.
- Build: `npm run build` passes (13 static pages, `/api/cloudinary/sign` dynamic).
  Tests: `npx vitest run` passes, 6 files / 35 tests (6 new admin-check tests).

## Verdicts

**1) SPEC COMPLIANCE: PASS (after fix).** The mission (Cloudinary supersedes the spec's
Storage wording) and all global constraints are satisfied: admin-only upload
authorization, no committed secrets, unchanged DA pricing/free-delivery threshold,
8 wilayas, no customer cancellation of pending orders, admin-only status changes,
and unchanged visual identity.

**2) TASK QUALITY: PASS (after fix).** Before the fix this was a FAIL on security
(F1). After F1 is resolved the implementation is correct, fail-closed, testable, and
free of client-side secret exposure. Remaining items are minor/operational follow-ups
(F2–F5), not blockers.

## Fixes made

- `frontend/src/lib/firebase-admin-check.ts` (new): bearer-header parsing and
  fail-closed admin verification via Firebase Auth + Firestore REST.
- `frontend/src/app/api/cloudinary/sign/route.ts`: requires and verifies an admin ID
  token before signing; adds `Cache-Control: no-store` to the signed response.
- `frontend/src/app/admin/products/page.tsx`: sends `user.getIdToken()` to the sign
  route with a signed-in guard.
- `frontend/src/lib/firebase-admin-check.test.ts` (new): 6 tests covering header
  parsing, admin/non-admin/invalid-token/upstream paths.
- `frontend/README.md`: documents the auth requirement for the sign route.

Fix commit: `11a6f48239f18ab1aa7851bc8a9b91f27281bf50`
