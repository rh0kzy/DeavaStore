# DeavaStore

**Deava — Jewelry for every version of you.**

A self-contained static storefront: product catalog, shopping cart, and order form, all in a single `index.html` (inline CSS/JS, no build step).

## Run locally

Open `index.html` in a browser, or serve the directory with any static server:

```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Deployment

Deployed on Vercel via Git integration: every push to `main` creates a preview deployment, and production deployments are created from the main branch as configured in Vercel.

## Firebase

Project: will-bc33c (web app DeavaStore). Config via NEXT_PUBLIC_FIREBASE_* env vars.
