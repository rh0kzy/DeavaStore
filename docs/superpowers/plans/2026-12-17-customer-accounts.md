# Phase 1 — Customer accounts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make customer accounts functional: self-service signup, role-aware login, orders linked to the signed-in user, owner-scoped Firestore rules, and account-aware navigation.

**Architecture:** Reuse the existing Firebase Auth + Firestore stack. Extend `AuthContext` with `signup`, make `placeOrder` accept an optional uid, parameterise the guest-only Firestore rules to also accept a signed-in owner, and update the login/signup pages and navigation. No new dependencies or Cloud Functions.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Firebase Auth/Firestore, Vitest + Testing Library, Firebase rules unit tests (mocha/chai via @firebase/rules-unit-testing).

**Spec:** `docs/superpowers/specs/2026-12-17-customer-accounts-design.md`

## Global Constraints

- Guest checkout contract, pricing and stock guarantees are unchanged.
- All visible strings use `t()`; new keys added to BOTH `en` and `fr` in `frontend/src/lib/i18n.ts`.
- Reuse existing Firebase Auth/Firestore; no new dependencies.
- Preserve all existing frontend tests (121) and backend rules tests.
- Mobile-first; reuse existing CSS tokens; no inline styles for new controls.
- `admins/{uid}` stays read-only (`write: false`).

## Review Focus

- A signed-in customer can register, log in, place an order and see it in `/orders`.
- A signed-in customer cannot read another user's order (rules + query).
- Guest checkout behaviour and all existing tests unchanged.
- Login redirect is correct for admin and customer.
- No admin credential or secret leaks; `admins/{uid}` writable only by no one.
- Mobile bar shows the Orders icon only when signed in; guests see the login icon.

---

### Task 1: AuthContext — add signup

**Files:**
- Modify: `frontend/src/context/AuthContext.tsx`
- Test: `frontend/src/context/AuthContext.dom.test.tsx`

**Interfaces:**
- Consumes: `auth()`, `db()`, `firebaseConfigured` from `@/lib/firebase`; `UserProfile` from `@/lib/types`.
- Produces: `signup(email, password): Promise<void>` on the context value; `user`, `profile`, `isAdmin`, `loading` unchanged.

- [ ] **Step 1: Write the failing test**

In `AuthContext.dom.test.tsx`, add a case (mocking firebase auth/db as the existing tests do) asserting that calling `signup("a@b.com", "secret")` invokes `createUserWithEmailAndPassword` and writes a `users/{uid}` document containing `uid`, `email`, empty profile fields and `createdAt` (number). Assert the context's `user` becomes the new user and `loading` becomes false.

- [ ] **Step 2: Run to verify it fails**

Run: `cd frontend && npx vitest run src/context/AuthContext.dom.test.tsx`
Expected: FAIL — `signup` is not a function.

- [ ] **Step 3: Implement `signup`**

In `AuthContext.tsx`: import `createUserWithEmailAndPassword`, `setDoc`, `doc`, `serverTimestamp` (or `Date.now()`). Add to the type and value:
```ts
signup: (email: string, password: string) => Promise<void>;
```
Implementation:
```ts
signup: async (email, password) => {
  const cred = await createUserWithEmailAndPassword(auth(), email, password);
  await setDoc(doc(db(), "users", cred.user.uid), {
    uid: cred.user.uid, email, name: "", phone: "", wilaya: "", address: "",
    createdAt: Date.now(),
  });
},
```
The existing `onAuthStateChanged` listener will populate `user`/`profile`/`isAdmin`.

- [ ] **Step 4: Run to verify it passes**

Run: `cd frontend && npx vitest run src/context/AuthContext.dom.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/context/AuthContext.tsx frontend/src/context/AuthContext.dom.test.tsx
git commit -m "feat(auth): add self-service signup"
```

---

### Task 2: Login redirect by role + Signup page

**Files:**
- Modify: `frontend/src/app/login/page.tsx`
- Create: `frontend/src/app/signup/page.tsx`
- Modify: `frontend/src/lib/i18n.ts` (EN + FR keys)

**Interfaces:**
- Consumes: `useAuth().login`, `useAuth().signup`, `useAuth().user`; `getDoc`, `doc`, `db` from `@/lib/firebase` (already exported).
- Produces: `/signup` route; login redirect admin -> `/admin`, customer -> `/`.

- [ ] **Step 1: Write the failing test**

Add `frontend/src/app/login/page.test.tsx` (jsdom) mocking `useAuth` so `login` resolves and `getDoc(doc(db(),"admins",uid))` returns exists=true for an admin uid and exists=false otherwise. Assert: admin login calls `router.push("/admin")`; customer login calls `router.push("/")`. Add `frontend/src/app/signup/page.test.tsx` asserting the form renders email/password/confirm fields and calls `signup` on submit.

- [ ] **Step 2: Run to verify they fail**

Run: `cd frontend && npx vitest run src/app/login src/app/signup`
Expected: FAIL — no signup route; login always pushes `/admin`.

- [ ] **Step 3: Implement login redirect**

In `login/page.tsx`, after `await login(email, password)`, read the current user's uid from `auth().currentUser` (or the returned credential), then `getDoc(doc(db(), "admins", uid))`; push `/admin` if it exists else `/`. Remove the unconditional `router.push("/admin")`.

- [ ] **Step 4: Create signup page**

`signup/page.tsx`: form with email, password, confirm; validate password === confirm and length >= 6; call `signup`; on success `router.push("/")`; show error otherwise. Link to `/login`.

- [ ] **Step 5: Add i18n keys**

Add to both `en` and `fr` in `i18n.ts`: `nav.signup`, `signup.title`, `signup.email`, `signup.password`, `signup.confirm`, `signup.submit`, `signup.error`, `signup.haveAccount`, `login.signup`. English values first; French translations.

- [ ] **Step 6: Run to verify they pass**

Run: `cd frontend && npx vitest run src/app/login src/app/signup && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/app/login/page.tsx frontend/src/app/signup frontend/src/lib/i18n.ts
git commit -m "feat(auth): role-aware login redirect and signup page"
```

---

### Task 3: placeOrder accepts uid + checkout prefill

**Files:**
- Modify: `frontend/src/lib/orders.ts` (`placeOrder` signature)
- Modify: `frontend/src/app/checkout/page.tsx`
- Test: `frontend/src/lib/orders.transaction.test.ts` (assert customerId)

**Interfaces:**
- Consumes: `useAuth()` from `@/context/AuthContext` (user, profile, loading).
- Produces: `placeOrder(customer, items, uid?: string): Promise<string>` — when `uid` given, `customerId = uid`, else `"guest"`.

- [ ] **Step 1: Write the failing test**

In `orders.transaction.test.ts`, add a case calling `placeOrder(customer, items, "user-uid")` and assert the created order doc has `customerId === "user-uid"`. Keep existing guest case asserting `"guest"`.

- [ ] **Step 2: Run to verify it fails**

Run: `cd frontend && npx vitest run src/lib/orders.transaction.test.ts`
Expected: FAIL — `placeOrder` ignores the third argument.

- [ ] **Step 3: Implement**

In `orders.ts`: change signature to `placeOrder(customer, items, uid?: string)` and set `customerId: uid ?? "guest"` in the transaction. In `checkout/page.tsx`: read `const { user, profile } = useAuth()`; pass `user?.uid` to `placeOrder`; prefill name/phone/wilaya/address from `profile` when available (editable). Keep guest flow when not signed in.

- [ ] **Step 4: Run to verify they pass**

Run: `cd frontend && npx vitest run src/lib/orders.transaction.test.ts src/app/checkout && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/lib/orders.ts frontend/src/app/checkout/page.tsx frontend/src/lib/orders.transaction.test.ts
git commit -m "feat(checkout): link orders to signed-in user"
```

---

### Task 4: Firestore rules — owner read + user create

**Files:**
- Modify: `backend/firestore.rules`
- Modify: `backend/tests/*.test.js` (add user-order cases)

**Interfaces:**
- Consumes: `signedIn()`, `isAdmin()`, `isOwner()`, `validGuestOrder()`, `stockDecrementMatchesOrder()`.
- Produces: `validUserOrder()`; parameterised `validOrderShape(expectedCustomerId)`.

- [ ] **Step 1: Write the failing tests**

In the rules test suite, add cases:
1. A signed-in user (uid "user-1") creates an order with `customerId: "user-1"` and reads it back -> allowed.
2. The same user cannot read an order with `customerId: "user-2"` -> denied.
3. A guest still cannot read any order -> denied.
Keep all existing guest cases green.

- [ ] **Step 2: Run to verify they fail**

Run: `cd backend && npm run test:rules` (or the rules test command)
Expected: FAIL — user order create/read denied.

- [ ] **Step 3: Implement rules**

In `firestore.rules`:
- `validOrderShape(expectedCustomerId)`: replace `request.resource.data.customerId == 'guest'` with `== expectedCustomerId`.
- `validGuestOrder()`: call `validOrderShape('guest')`.
- Add `validUserOrder()`: `signedIn() && validOrderShape(request.auth.uid)` plus the same items/honesty/stock/subtotal/delivery/total checks as `validGuestOrder()`.
- create: `isAdmin() || validGuestOrder() || validUserOrder()`.
- read: `isAdmin() || (signedIn() && resource.data.customerId == request.auth.uid)`.
- `stockDecrementMatchesOrder`: allow `customerId == 'guest' || (signedIn() && customerId == request.auth.uid)`.

- [ ] **Step 4: Run to verify they pass**

Run: `cd backend && npm run test:rules`
Expected: all green (existing + new).

- [ ] **Step 5: Commit**

```bash
git add backend/firestore.rules backend/tests
git commit -m "feat(rules): allow customers to create and read own orders"
```

---

### Task 5: Navigation — desktop + mobile bar

**Files:**
- Modify: `frontend/src/components/Header.tsx`
- Modify: `frontend/src/app/globals.css`
- Test: `frontend/src/components/Header.test.tsx`

**Interfaces:**
- Consumes: `useAuth()` (user, isAdmin, logout); `t("nav.orders")`, `t("nav.login")`.
- Produces: desktop nav shows `Orders` + `Log out` for any signed-in user; `Admin` only for admins; login icon only when logged out. Mobile bar shows compact `Orders` icon (next to cart) when signed in.

- [ ] **Step 1: Write the failing tests**

In `Header.test.tsx`, update the auth mock to support `user` (already hoisted). Add cases:
1. Logged-in non-admin: desktop nav has `/orders` and `Log out`, no `/admin`, no login icon; mobile bar has `a.orders-mini` linking `/orders`.
2. Logged-out: mobile bar has no `orders-mini`; login icon present.
3. Admin: desktop has `/admin`, `/orders`, `Log out`.

- [ ] **Step 2: Run to verify they fail**

Run: `cd frontend && npx vitest run src/components/Header.test.tsx`
Expected: FAIL — Orders only shown for admins; no mobile orders icon.

- [ ] **Step 3: Implement**

Desktop nav: replace
```tsx
{isAdmin && <Link href="/admin">{t("nav.admin")}</Link>}
{isAdmin ? <><Link href="/orders">{t("nav.orders")}</Link><button onClick={() => logout()}>{t("nav.logout")}</button></> : (login icon)}
```
with
```tsx
{isAdmin && <Link href="/admin" className="nav-icon" ...>{t("nav.admin")}</Link>}
{user ? <><Link href="/orders" className="nav-icon" aria-label={t("nav.orders")} ...>...</Link><button onClick={() => logout()}>{t("nav.logout")}</button></> : (login icon)}
```
Mobile bar: inside `.mobile-actions`, before the cart, add when `user`:
```tsx
<Link href="/orders" className="orders-mini" aria-label={t("nav.orders")} ...>...</Link>
```
CSS: `.orders-mini` mirroring `.cart-mini` (compact icon + tap target).

- [ ] **Step 4: Run to verify they pass**

Run: `cd frontend && npx vitest run src/components/Header.test.tsx && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/Header.tsx frontend/src/app/globals.css frontend/src/components/Header.test.tsx
git commit -m "feat(nav): show orders for signed-in customers"
```

---

### Task 6: Full verification + cleanup

- [ ] **Step 1: Run full frontend suite**

Run: `cd frontend && npm test`
Expected: all green (existing 121 + new).

- [ ] **Step 2: Run rules tests**

Run: `cd backend && npm run test:rules`
Expected: all green.

- [ ] **Step 3: Build**

Run: `cd frontend && npm run build`
Expected: success.

- [ ] **Step 4: Commit any remaining changes and push (after user approval)**

```bash
git status --short
```
If clean, done. Otherwise commit. Push only on explicit user request.
