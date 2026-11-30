# Review report — UI fidelity polish (`polish/ui-fidelity`)

Reviewed commits: `4915290` (polish), `f2afb66` (report). Fix commit made during review: `f5ae1b2edcc5460f73bf0e2e29c5a9b23b121a66`.

## Method

- Read the spec, `REVIEW_DIFF.txt`, `IMPLEMENTER_REPORT.md`, legacy `index.html`, and all changed/adjacent frontend files.
- Verified the recovered `deava-logo.png` is byte-identical to the single PNG data URI in legacy `index.html` (86,488 bytes, valid PNG magic), and that CSS tokens/geometry match the legacy tokens exactly.
- Ran `cd frontend && npm run build` and `npx vitest run` (before and after fixes): 12 routes built, 2 files / 9 tests passed.
- Drove the built app with headless Chromium via CDP at 320, 390 and 1280 px: measured `scrollWidth` vs `clientWidth`, enumerated overflowing elements, checked shop search visibility, anchor scroll positions, and the accessibility tree.

## Findings

### Important — fixed: Instagram link names hid the new alt text

`page.tsx` added descriptive `alt` strings for the eight gallery photos but also put `aria-label="Deava on Instagram, photo N"` on each wrapping `<a>`. The accessible name of a link comes from `aria-label`, so all eight descriptions were unreachable to screen readers (verified in the AX tree: all links announced as "Deava on Instagram, photo 1…8"). **Fix:** removed the `aria-label` (and the now-unused `index` parameter); the accessible names are now the descriptive image alts. Verified in the AX tree after the fix.

### Important — fixed: in-page anchors landed under the sticky header

`globals.css` added a sticky header that measures 121 px at 390 px, 115 px at 320 px and 111 px at 1280 px (nav wraps), but kept `[id]{scroll-margin-top:88px}`. Clicking the hero's "Shop tonight's drop" CTA put the target at y=88 — 23–33 px under the header, with the "The collection" heading partially hidden at mobile width (heading top 110 px vs header bottom 121 px). **Fix:** `scroll-margin-top:130px` with an explanatory comment. Verified after the fix: `#shop` target y=130, heading y=152 at 390 px, clear of the header at all tested widths.

### Observations (not fixed)

- `body{overflow-x:clip}` suppresses rather than repairs potential overflow. Direct measurement found no overflowing elements and `scrollWidth === clientWidth` at 320/390/1280 px on `/` and `/shop`, so it is a harmless guard here.
- Promo copy still says "Free delivery over 8,000 DA" while the cart rule is free at ≥8,000 DA. This is inherited from the legacy page and unchanged by this diff; changing it would reduce the requested fidelity. Note for a future copy-only fix.
- Chromium only; Firefox/Safari not exercised. Live Firestore images not exercised (no `NEXT_PUBLIC_FIREBASE_*` config in the worktree), but the local-URL precedence is unit-tested.

## Constraint check

Prices remain DA; free delivery ≥8,000 DA / 600 DA otherwise and the eight-wilaya list are untouched and still correct in `types.ts`/`cart.test.ts`. No order-status or stock logic was changed, so the "customer cannot cancel pending; admin-only status changes; no stock re-credit" rules are intact. No secrets or Firebase credentials were added; only local images, CSS, markup and a pure test/helper were committed. Dark gothic identity preserved (tokens copied verbatim from the legacy page and the exact legacy logo asset).

## Verdicts

1. **SPEC COMPLIANCE: PASS (after fixes).** The mission's fidelity, local-photo fallback, mobile-search visibility, accessibility and no-overflow goals are met. The two accessibility defects above were blocking an unconditional pass and have been fixed and verified.
2. **TASK QUALITY: PASS (after fixes).** Build and 9 tests pass; the fallback helper is deterministic, Firestore-first, typed and covered; no new dependencies, secrets, Firebase changes or YAGNI-heavy abstractions beyond a small, justified 10-photo mapping; error handling in adjacent catalogue code is unchanged and adequate. Clean commit scope (no harness artifacts committed).

## Independent cross-review (second reviewer)

Verified the branch again after f5ae1b2: npm run build (12 routes) and npx vitest run (2 files / 9 tests) both pass. Cross-checked the legacy CSS tokens against globals.css (identical values), the recovered logo (760x326 PNG, 86,488 bytes, matching the legacy --ar:760/326), and every exact slug/id in backend/seed.mjs against EXACT_IMAGES (all ten seeded products map to their shipped photo). productImageUrl keeps Firestore imageUrls[0] first, so seeded Storage URLs still win.

Headless Chromium checks at 320, 375, 390, 768 and 1440 px on / and /shop: scrollWidth <= clientWidth, no element with a bounding rect outside the viewport, script logo visible in header and hero, promo/copy and CTAs intact, category chips wrap and the full-width search input is visible on mobile. No new Critical or Important findings beyond the two already fixed in f5ae1b2; the removed Instagram aria-label and the 130 px anchor offset were independently confirmed as the right fixes.

Agreed verdicts: SPEC COMPLIANCE: PASS (after fixes); TASK QUALITY: PASS (after fixes). No further code changes were needed in this review pass.
