# DeavaStore frontend

Next.js (App Router, React 19, TypeScript) storefront connected to Firebase.

## Setup

1. Copy `.env.example` to `.env.local` and fill in the Firebase web app config.
2. `npm install`
3. `npm run dev`

## Firebase

- Firestore: `products`, `users`, `admins`, `orders`
- Auth: email/password
- Storage: `products/` images
- First admin: create the Firebase Auth user, then add a document `admins/{uid}` in Firestore (manual bootstrap; rules block all other writes).

## Rules

Security rules live in `../backend/`. Deploy them with the Firebase CLI from the repository root (`firebase deploy --only firestore:rules,storage`).

## Prices

DA currency. Free delivery from 8,000 DA, otherwise 600 DA. Customers cannot cancel a pending order; only admins change statuses.
