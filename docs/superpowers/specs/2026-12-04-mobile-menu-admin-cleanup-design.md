# Mobile menu — discreet admin login (short design)

Date: 2026-12-04

## Intent / why
On small screens the hamburger opens a full-sheet menu that currently mixes storefront links with
admin/account links (Orders, Admin, Log in, Log out). The user wants the mobile sheet limited to
shopping links, with one discreet login icon at the bottom as the entry point to the admin panel.

## Goals
- Mobile sheet nav keeps only: Shop, Categories, Contact, Cart.
- Remove from the mobile sheet: Orders (/orders), Admin (/admin), Log in (text link), Log out (button).
- Add a small person icon at the bottom of the sheet (in `.mobile-menu-foot`) linking to `/login`.
- Keep the desktop nav exactly as it is (icon login, Admin/Orders/Log out for admins).
- Keep the cart accessible: the compact cart icon stays in the header bar and in the sheet.

## Non-goals / anti-goals
- No auth logic, Firestore rules or routing changes.
- No new dependencies or icon library; reuse the existing inline SVG.
- No redesign of the sheet, its animation, focus trap or safe-area handling.
- Do not remove the desktop admin controls.

## Constraints
- All visible strings go through `t()` / `i18n.ts` keys; no hardcoded English/French.
- Preserve accessible names: `aria-label={t("nav.login")}`, `title`, `aria-hidden` on SVG.
- Keep existing class names used by tests (`.mobile-menu`, `.mobile-menu-foot`, `.cart-mini`).
- Responsive, dark gothic palette via existing CSS tokens.

## Approaches considered
1. **Small login icon in the sheet footer (chosen).** Minimal diff, mirrors the existing desktop
   person icon, keeps the shopping list clean. Admin reach stays one tap away.
2. Smaller text "Log in" link kept in the list. Rejected: still reads as an admin item in the list.
3. Floating login button in the header bar. Rejected: changes bar layout and wasn't requested.

## Implementation details
- `frontend/src/components/Header.tsx`: trim the `<nav>` inside `.mobile-menu`; add the person SVG
  as a `<Link href="/login" className="login-mini">` in `.mobile-menu-foot`, before/next to the
  language switcher. Remove now-unused `logout` usage only if desktop still needs it (it does).
- `frontend/src/app/globals.css`: `.mobile-menu-foot .login-mini` — small icon, subtle container,
  minimum 40-44px tap target, focus-visible ring, hover color via existing tokens.
- `frontend/src/components/Header.test.tsx`: add a mobile-menu case asserting no Admin/Orders/
  Log out text links in the sheet and that a labelled login icon links to `/login`.

## Left to the implementer
Exact pixel sizing and placement of the icon within the footer; no new i18n keys needed.
