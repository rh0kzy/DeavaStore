# DeavaStore frontend

Next.js (App Router, React 19, TypeScript) storefront connected to Firebase, with product images hosted on Cloudinary.

## Setup

1. Copy `.env.example` to `.env.local` and fill in the Firebase web app config and the Cloudinary config (already set in Vercel). `NEXT_PUBLIC_SITE_URL` defaults to `https://deava.store` in production.
2. `npm ci`
3. `npm run dev` (http://localhost:3000)

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next.js development server |
| `npm run build` | production build |
| `npm start` | serve the production build |
| `npx tsc --noEmit` | typecheck (used by CI; `npm run lint` / `next lint` is deprecated in Next 15 and needs interactive ESLint setup) |
| `npm test` | unit tests with Vitest |

The GitHub Actions workflow in `../.github/workflows/ci.yml` runs typecheck, tests and build on pushes to `main` and on pull requests.

Tests use portable paths and run in CI without Python/numpy.

## Firebase

- Firestore: `products`, `users` (legacy customer profiles), `admins`, `orders`
- Auth: email/password — **admin accounts only**. Customers never create an account; checkout is guest-only. Admin sign-in is at `/login` (non-admin accounts are rejected and signed out), and the admin can change the password at `/admin/settings`.
- Firebase Storage is **no longer used**; product images are uploaded to Cloudinary instead.
- First admin: create the Firebase Auth user, then add a document `admins/{uid}` in Firestore (manual bootstrap; rules block all other writes).

## Cloudinary

- Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in the environment; the secret is server-only and must never be exposed to the browser. `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` is an optional public copy of the cloud name for client-side image URLs.
- `POST /api/cloudinary/sign` requires the signed-in admin's Firebase ID token in the `Authorization: Bearer <idToken>` header. It verifies the token (via Firebase Auth `accounts:lookup` with the public web API key) and the caller's `admins/{uid}` document (via the Firestore REST API with the same token) before generating a timestamped SHA1 signature for the `deavastore/products` folder. Anonymous and non-admin callers get 401/403. The admin products page then uploads the file directly to `https://api.cloudinary.com/<cloudName>/image/upload` and stores `secure_url` in the product's `imageUrls`. No privileged credential is added: the Cloudinary secret stays server-only.

## Order notification emails

After checkout saves an order, the client fires a best-effort `POST /api/orders/notify` with the order id (a notification failure never blocks the order confirmation). The route uses the Firebase Admin SDK to verify the order and set a `notifiedAt` marker (one email per order), then sends the order summary via SMTP (`nodemailer`) to the owner.

Server-only env vars: `FIREBASE_SERVICE_ACCOUNT` (service account JSON), `SMTP_USER` (sending mailbox), `SMTP_PASS` (app password, e.g. Gmail app password), `ORDER_NOTIFY_TO` (recipient, defaults to `SMTP_USER`), optional `SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` (defaults `smtp.gmail.com` / `465` / `true`). Never expose these to the browser.

## Rules

Security rules live in `../backend/`. Deploy them with the Firebase CLI from `backend/` (`firebase deploy --only firestore:rules,storage`). Product images now go to Cloudinary, so the Storage rules are not used for that path. To validate rules locally, use the Firebase emulator (`npx firebase-tools emulators:exec --only firestore,storage --project will-bc33c` from `backend/`). See `../backend/README.md` for the rule contract.

## Prices

Currency: DA. Current checkout computes delivery per wilaya (home vs stopdesk); the legacy flat 600 DA / 8,000 DA free-delivery wording in older notes is obsolete. Customers cannot cancel a pending order; only admins change statuses.

## Not implemented yet

The UI now has basic i18n (French/English toggle); deeper localisation (Arabic) is still possible.

## Mobile / PWA

This is a responsive website, **not a native app**: there is no Expo/React Native or Capacitor project in the repository. The storefront adapts to phone screens via CSS breakpoints at 720px (and 1000px for the admin area).

An installable Progressive Web App is provided: `public/manifest.webmanifest` (standalone display, 192/512 maskable icons in `public/icons/`), iOS metadata (`apple-mobile-web-app-capable`, `apple-touch-icon`, mask icon) and a minimal service worker (`public/sw.js`) that precaches the app shell (`/`, `/offline`, manifest, icons, logo) and serves `/offline` when a navigation fails while offline. Offline support is best-effort: the catalogue and order placement still require a live connection to Firebase/Cloudinary; the service worker never serves stale product or order data.
