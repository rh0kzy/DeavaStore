# Review report — admin dashboard rebuild (feat/admin-dashboard)

Reviewed diff: `REVIEW_DIFF.txt` (mission commit `edcf220`; the diff also contains
the earlier, out-of-scope hero-emblem commit `e8e8065` and the implementer report
commit `8cfa015`). Spec: `docs/superpowers/specs/2026-11-30-deava-backend-firebase-design.md`.

## Verdict 1 — SPEC COMPLIANCE: PASS

- All three admin routes render through `AdminShell`, which gates on the
  `admins/{uid}` document and only mounts children after authorisation; children
  additionally gate data loading on `useAdminAccess()`.
- Firestore rules (`backend/firestore.rules`) and the Cloudinary signing route are
  untouched: product/status writes remain admin-only, customers have no cancel
  path in the UI, and uploads still require a bearer ID token verified server-side
  via `checkFirebaseAdmin`.
- Product CRUD is preserved verbatim (slugify + transactional collision check and
  atomic rename in `saveProduct`, active toggle, specs parsing, validation,
  signed upload with `user.getIdToken()`). Changes are limited to layout/state.
- Design tokens unchanged: `--bg #0b090c`, `--panel #171016`, `--bone #fbf9f6`,
  `--garnet #6c3a4b`, `--garnet2 #a47a88`. Prices use `formatPrice` (DA).
- Public `ProductCard` low-stock (<5) and out-of-stock badges are unchanged.
- No secrets, config or dependency changes introduced.
- The spec leaves exact admin screen composition to the builder; stats, order
  filters/expansion, product editor/catalog and responsive shell satisfy its goals.
- `npm run build` and `npx vitest run` green before and after the fixes below.

## Verdict 2 — TASK QUALITY: PASS after fixes

### Fixed (Important)

1. **AdminShell guard flash.** When auth `loading` flipped to false for a valid
   admin, `checking` was still false, so `pending` evaluated false and one frame
   of "Access denied" was painted before the effect set `checking`. Symmetrically,
   a stale admin shell could render for one frame after logout. Added a `checked`
   flag to the pending condition and `!user` to the denial condition. The fresh
   per-mount `admins/{uid}` check was kept so a revoked role is picked up on
   navigation; Firestore rules remain the actual write enforcement.
2. **Order expansion not keyboard accessible.** The `<tr onClick>` toggle had no
   keyboard path, no `aria-expanded` and no programmatic relation to the detail
   row. Added a real button in the Order cell with `aria-expanded`/
   `aria-controls`, an `id` on the detail row, `stopPropagation` to avoid a
   double toggle, and a chevron affordance in CSS. Pointer row-click still works.
3. **Product catalog load failure had no recovery.** The error alert had no retry
   and the catalog fell back to "No products yet". Added a `loadFailed` flag and
   a "Try again" button; a successful load clears stale errors, and submit/delete
   clear `loadFailed` so the retry button never appears for CRUD errors.

### Remaining concerns (Minor / informational)

- The shell still performs its own `admins/{uid}` read in addition to AuthContext's
  (one extra small read per admin route mount). Kept deliberately for role
  freshness on client-side navigation; not a security dependency.
- "Total revenue" sums every order total including `cancelled` orders; the spec
  does not define revenue semantics, so this is a product decision, not a defect.
- On screens ≤720px `.admin-recent-head` is hidden, so the recent-orders cells
  lose visible column labels (ARIA roles remain). No overflow was observed in code.
- No admin-specific automated tests were added (the repo has no React testing
  library); verification is build/type/test-suite level only — no live Firebase,
  emulator or browser pass was available.
- Any status transition is allowed from the select (e.g. delivered → pending);
  the spec grants admins full status control, so this is acceptable.
- `!important` is used only on `.admin-checkbox` to override the global
  `form input{width:100%}`; justified, no broader specificity conflict.

## Verification after fixes

- `cd frontend && npm run build`: compiled successfully, 12/12 static pages.
- `npx vitest run`: 7/7 test files, 40/40 tests passed.

