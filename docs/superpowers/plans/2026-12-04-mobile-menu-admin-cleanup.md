# Mobile menu — discreet admin login Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Clean the mobile hamburger sheet so it only offers shopping links, with a small login icon at the bottom leading to /login.

**Architecture:** The sheet is rendered inside the existing client `Header` component; trimming its `<nav>` and extending `.mobile-menu-foot` is enough. Styling stays in the global stylesheet using existing color tokens; the desktop nav and auth logic are untouched.

**Tech Stack:** Next.js 15 App Router, React 19, TypeScript, Vitest + Testing Library, plain CSS.

**Spec:** `docs/superpowers/specs/2026-12-04-mobile-menu-admin-cleanup-design.md`

## Global Constraints

- All visible strings use `t()`; no hardcoded English/French. No new i18n keys are needed.
- Reuse the existing inline person SVG from the desktop login icon; no icon library or new dependency.
- Keep `aria-label={`t("nav.login")}` and `aria-hidden` on the SVG; keep the 40-44px minimum tap target.
- Do not change `nav.desktop-nav`, AdminShell, auth context, Firestore rules or route files.
- Keep existing class names `.mobile-menu`, `.mobile-menu-foot`, `.cart-mini` and `.login-mini` (new).
- Use existing CSS color tokens only; respect `prefers-reduced-motion` and safe-area rules already in place.

## Review Focus

- Logged-in admin on mobile: the sheet must not expose Admin/Orders/Log out, yet `/admin` stays reachable through the existing AdminShell; test the sheet with `isAdmin: true`.
- Logged-out visitor: the bottom icon must still lead to `/login` with an accessible name; test `getByLabelText("Log in")` inside the sheet.
- Desktop regression: the desktop login icon and admin links must remain; keep the existing desktop test green.
- Keyboard/focus trap: adding a link inside `.mobile-menu` must remain reachable by Tab and not break Escape; assert the new link is in the sheet DOM.
- Small viewport / safe area: the footer icon wraps next to the language switcher without horizontal overflow; covered by CSS review rather than a unit test.

---

### Task 1: Clean mobile sheet and add compact login icon

**Files:**
- Modify: `frontend/src/components/Header.tsx` (mobile `<nav>` block and `.mobile-menu-foot`)
- Modify: `frontend/src/app/globals.css` (`.mobile-menu-foot` area, ~line 141)
- Test: `frontend/src/components/Header.test.tsx`

**Interfaces:**
- Consumes: `useAuth()` from `@/context/AuthContext` (only `user`, `isAdmin`, `logout` — as today), `useLanguage().t`, `t("nav.login")`, `t("nav.cart", { count })`.
- Produces: a `<Link href="/login" className="login-mini" aria-label={t("nav.login")}>` inside `div.mobile-menu-foot`; no other public interface changes.

- [ ] **Step 1: Write the failing tests**

Add to `frontend/src/components/Header.test.tsx`:

```tsx
it("keeps the mobile sheet to shopping links and puts login at the bottom", () => {
  const { container } = render(<Header />);
  fireEvent.click(screen.getAllByLabelText("Open menu")[0]);
  const sheet = container.querySelector(".mobile-menu")!;
  const links = Array.from(sheet.querySelectorAll("a"));
  const hrefs = links.map((a) => a.getAttribute("href"));
  expect(hrefs).toContain("/shop");
  expect(hrefs).toContain("/shop#categories");
  expect(hrefs).toContain("/contact");
  expect(hrefs).toContain("/checkout");
  expect(hrefs).not.toContain("/orders");
  expect(hrefs).not.toContain("/admin");
  const login = sheet.querySelector("a.login-mini") as HTMLAnchorElement;
  expect(login).toBeTruthy();
  expect(login.getAttribute("href")).toBe("/login");
  expect(login.getAttribute("aria-label")).toBe("Log in");
});
```

Also assert `sheet.querySelector("nav a[href='/login']")` is null: login must live in the footer, not the list.

Add an admin-state case using a one-off mock override (or a second `vi.mock` setup in a nested `describe`) asserting that with `isAdmin: true` the sheet has no `/admin`, `/orders` or Log out button, while the desktop nav still has them.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd frontend && npx vitest run src/components/Header.test.tsx`
Expected: FAIL — `.login-mini` not found and `/orders`, `/admin`, `/login` still present in the sheet.

- [ ] **Step 3: Implement the Header change**

In `Header.tsx`, remove from the `<nav>` inside `.mobile-menu`: the `/orders` link, the `{isAdmin && <Link href="/admin">...}` line, and the `isAdmin ? logout button : <Link href="/login">...` branch. Keep Shop, Categories, Contact and the `/checkout` link. Leave the desktop `nav.desktop-nav` untouched.

In `.mobile-menu-foot`, add a `<Link href="/login" className="login-mini" aria-label={t("nav.login")} title={t("nav.login")}>` containing the same person SVG used by the desktop login icon (`viewBox="0 0 24 24"`, width/height 20, stroke `currentColor`, strokeWidth 1.4, `aria-hidden`).

- [ ] **Step 4: Add the CSS**

In `globals.css`, extend the `.mobile-menu-foot` block: `.mobile-menu-foot a.login-mini` shown inline-flex, 40-44px min size, centered, subtle 1px border using `var(--line)`, `color: var(--mute)`, hover/focus-visible `color: var(--garnet2)`, existing focus-visible outline; keep the flex-wrap layout.

- [ ] **Step 5: Run tests, typecheck and build**

Run: `cd frontend && npx vitest run src/components/Header.test.tsx && npx tsc --noEmit`
Expected: PASS (all Header tests green, no TypeScript errors).
Run: `cd frontend && npm run build`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/Header.tsx frontend/src/app/globals.css frontend/src/components/Header.test.tsx docs/superpowers/specs/2026-12-04-mobile-menu-admin-cleanup-design.md docs/superpowers/plans/2026-12-04-mobile-menu-admin-cleanup.md
git commit -m "feat: simplify mobile menu and add discreet login icon"
```
