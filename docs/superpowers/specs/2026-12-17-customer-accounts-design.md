# Phase 1 — Customer accounts that actually work

Date: 2026-12-17

## Intent / why
Customers can already sign in with Firebase, but the account is a dead end:
orders are always written with `customerId: "guest"`, Firestore rules only let
admins read orders, the login page always sends everyone to `/admin`, and
there is no signup. The `/orders` page therefore never shows anything for a
real customer. This phase makes accounts functional: register, sign in,
place orders under your uid, and read your own order history.

## Goals
- Self-service signup (email + password) creating a `users/{uid}` profile.
- Role-aware login redirect: admin -> `/admin`, customer -> `/`.
- Logged-in customers place orders with `customerId = "guest"` (unchanged guest
  contract) plus a `userId = uid` field; guests have no `userId`.
- Firestore rules allow a signed-in user to read their own orders and to
  create an order whose `customerId` equals their uid, with the same
  server-derived price/stock guarantees as guest checkout.
- `/orders` shows the signed-in customer's orders (already wired to
  `getMyOrders(uid)`).
- Navigation: desktop shows `Orders` + `Log out` for any signed-in user,
  `Admin` only for admins, and the login icon only when logged out.
  Mobile bar shows a compact `Orders` icon next to the cart when signed in.
- Guest checkout remains fully supported and unchanged in behaviour.

## Non-goals / anti-goals
- No customer profile editing page (deferred; profile is read for checkout
  prefill only).
- No password reset, email verification, or OAuth providers.
- No online payment (Phase 4).
- No product variants (Phase 3).
- No admin-side user management beyond existing `admins/{uid}`.
- Do not change the guest checkout contract or pricing/stock guarantees.

## Constraints
- Keep the Spark tier: no Cloud Functions; rules remain the server authority.
- All visible strings go through `t()` / `i18n.ts` (add keys for signup).
- Reuse existing Firebase Auth + Firestore; no new dependencies.
- Preserve existing tests; rules tests in `backend/tests` must stay green.
- Mobile-first, dark gothic palette, existing CSS tokens.

## Approaches considered
1. **Role-aware auth + linked orders (chosen).** Add `signup` to
   AuthContext, role-based redirect in Login, optional `uid` in placeOrder,
   and owner-scoped rules. Smallest change that makes accounts real.
2. Admin-provisioned accounts only. Rejected: no self-service signup means
   the feature is barely usable and admins become a bottleneck.
3. Full account/profile page now. Rejected: doubles scope; profile editing
   can follow once accounts work end to end.

## Parts of the how (decided)
- `AuthContext`: add `signup(email, password)` using
  `createUserWithEmailAndPassword`, then write `users/{uid}` with
  `{ uid, email, name: "", phone: "", wilaya: "", address: "", createdAt }`.
  Also expose `user` (already) and keep `profile`.
- `/signup` page mirroring `/login` (email, password, confirm), with a
  link back to `/login`; `/login` gets a "Create account" link.
- Login redirect: after successful sign-in, read `admins/{uid}`; if exists
  push `/admin`, else push `/`. Use a direct Firestore read to avoid
  waiting for the async `isAdmin` state.
- `placeOrder(customer, items, uid?)`: always sets `customerId = "guest"`;
  when `uid` is provided, also sets `userId = uid`. Checkout reads `useAuth().user`
  and passes `user?.uid`. Also prefill the guest form from `profile` when
  logged in (editable).
- `getMyOrders` filters by `userId == uid`.
- Firestore rules:
  - `orders` read: `isAdmin() || (signedIn() && resource.data.userId == request.auth.uid)`.
  - `validOrderShape(expectedCustomerId)`: parameterise the customerId
    check; `validGuestOrder` calls it with `'guest'`; add
    `validUserOrder` calling it with `request.auth.uid` + `signedIn()`.
  - create: `isAdmin() || validGuestOrder() || validUserOrder()`.
  - `stockDecrementMatchesOrder`: accept `customerId == 'guest' || (signedIn() && customerId == request.auth.uid)`.
- Nav (desktop + mobile bar): show `Orders` and `Log out` for any signed-in
  user; `Admin` only for admins; login icon only when logged out.
  Mobile bar: compact `Orders` icon next to the cart when signed in.
- i18n: add `nav.signup`, `signup.*`, `orders.*` (already present) keys
  in EN and FR.

## Left to the builder
- Exact redirect timing and whether to await profile fetch before redirect.
- Whether the signup form collects name/phone up front or leaves them empty
  for later (default: empty, editable later).
- CSS for the new mobile Orders icon (reuse the cart icon style).
- Rule tests: add cases for a signed-in user creating and reading their own
  order; keep all existing guest tests green.

## Review focus (for the final reviewer)
- A signed-in customer can create an order and read it back via `/orders`.
- A signed-in customer cannot read another user's order (rules).
- Guest checkout behaviour and all existing tests unchanged.
- Login redirect is correct for both admin and customer.
- No secret or admin credential leaks; `admins/{uid}` stays read-only.
- Mobile bar Orders icon only appears when signed in; guests see login icon.
