# Account settings — change password — design

2026-12-30

## Intent

Let a signed-in user (customer or admin) change their account password from the site.

## Goals

- `/settings` public account page for any signed-in user (sign-in prompt when logged out).
- `/admin/settings` page inside the admin shell for the store owner.
- Form fields: current password, new password, confirm new password; validation and EN/FR feedback.
- `AuthContext.changePassword(currentPassword, newPassword)` re-authenticates with the current password then calls Firebase `updatePassword`.
- Header (desktop + mobile menu) links signed-in users to `/settings`; admin sidebar links to `/admin/settings`.

## Non-goals

- Email change, forgot-password flow, profile editing (not requested).
- Firestore rules changes (passwords live in Firebase Auth only).

## Design

- `AuthContext`: `changePassword` uses `EmailAuthProvider.credential(user.email, currentPassword)`, `reauthenticateWithCredential`, `updatePassword`.
- `PasswordField`: add optional `label` prop so settings fields can show distinct labels while keeping the default.
- `ChangePasswordForm` component: local validation (both fields filled, min 6 chars, confirm matches, new differs from current), busy state, clears fields on success, maps Firebase error codes (`auth/wrong-password`, `auth/invalid-credential`, `auth/weak-password`, `auth/too-many-requests`) to translated messages.
- `/settings` shows title, signed-in email, form; `/admin/settings` wraps the same form in `AdminShell`.
- i18n keys EN/FR: `nav.settings`, `settings.*`, `admin.settingsTitle`, `admin.settingsDescription`.

## Verification

- Vitest: AuthContext changePassword, form validation/success/errors, settings page signed-out/in, settings FR render, Header settings links.
- `npm test`, `npx tsc --noEmit`, `npm run build`; commit + push main.
