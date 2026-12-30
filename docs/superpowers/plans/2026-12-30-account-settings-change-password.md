# Account Settings Change Password Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans (native). Steps use checkbox syntax.

**Goal:** Add `/settings` and `/admin/settings` pages where a signed-in user changes their password.

**Architecture:** `AuthContext.changePassword` re-authenticates then updates the Firebase Auth password. A shared `ChangePasswordForm` component is used by both pages; navigation links added in Header and AdminShell.

**Tech Stack:** Next.js App Router, React 19, TypeScript, Firebase Auth, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-30-account-settings-change-password-design.md`

## Global Constraints

- All visible strings via `t()` in EN + FR dictionaries.
- No Firestore rules changes.
- Existing login/signup flows and Header mobile-sheet tests keep passing.

## Review Focus

- Wrong current password returns a clear translated error without clearing fields.
- New password shorter than 6 or mismatching confirm never calls Firebase.
- Signed-out visitor on `/settings` gets a login link, not the form.
- Re-authentication happens before `updatePassword` (Firebase requires a recent login).

---

### Task 1: AuthContext changePassword

**Files:** `frontend/src/context/AuthContext.tsx`, `frontend/src/context/AuthContext.dom.test.tsx`

- [ ] Add `changePassword(currentPassword, newPassword)` using `EmailAuthProvider.credential`, `reauthenticateWithCredential`, `updatePassword`; throws when no signed-in email.
- [ ] Update Firebase auth mocks and add test asserting credential + reauth + update order; run test.

### Task 2: Settings UI, i18n, navigation

**Files:** `frontend/src/components/PasswordField.tsx`, new `frontend/src/components/ChangePasswordForm.tsx`, new `frontend/src/app/settings/page.tsx`, new `frontend/src/app/admin/settings/page.tsx`, `frontend/src/components/Header.tsx`, `frontend/src/components/AdminShell.tsx`, `frontend/src/lib/i18n.ts`, `frontend/src/app/globals.css`, tests.

- [ ] Add i18n keys EN/FR and update `i18n.test.ts`.
- [ ] Add optional `label` prop to `PasswordField`.
- [ ] Build `ChangePasswordForm` with validation, error mapping, success state; tests for mismatch/short/wrong password/success.
- [ ] Add `/settings` page (auth gate) + tests, FR test; `/admin/settings` page; Header + AdminShell links + Header test.
- [ ] Run `npm test`, `npx tsc --noEmit`, `npm run build`.

### Task 3: Commit, push, Obsidian

- [ ] Commit `feat(auth): add account settings to change password`, push main.
- [ ] Create Obsidian session note and update description; sync vault.
