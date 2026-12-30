# DeavaStore

**Deava — Jewelry for every version of you.**

Boutique en ligne de bijoux. Le site public est une application **Next.js 15 (App Router) + React 19 + TypeScript** dans [`frontend/`](frontend/), connectée à **Firebase** (Firestore, Auth) pour les produits, les commandes et l'administration. Les photos produits sont hébergées sur **Cloudinary**.

> `index.html` à la racine est la **version statique historique** (site d'origine en CSS/JS inline, 140 Ko). Il n'est plus le point d'entrée et n'est pas déployé ; il est conservé pour référence.

## Structure

- `frontend/` — application Next.js (boutique, panier, checkout, espace admin, route `/api/cloudinary/sign`).
- `backend/` — configuration Firebase : `firestore.rules`, `storage.rules`, `firebase.json`, `seed.mjs` (import catalogue via Firebase Admin SDK).
- `docs/` — rapports de revue et notes de conception.

## Développement

Prérequis : Node.js 22 (version utilisée en CI), npm, un projet Firebase (ici `will-bc33c`) et un compte Cloudinary.

```bash
cd frontend
cp .env.example .env.local   # renseigner les variables (voir ci-dessous)
npm ci
npm run dev                  # http://localhost:3000
```

Commandes utiles dans `frontend/` :

| Commande | Rôle |
| --- | --- |
| `npm run dev` | serveur de développement Next.js |
| `npm run build` | build de production |
| `npm start` | sert le build de production |
| `npx tsc --noEmit` | vérification des types (utilisée par la CI) |
| `npm test` | tests unitaires Vitest |

Dans `backend/` : `npm ci` puis `npm run seed` pour importer le catalogue (nécessite des credentials Admin SDK, jamais commités).

## Variables d'environnement

Copier `frontend/.env.example` vers `frontend/.env.local` et renseigner :

- `NEXT_PUBLIC_SITE_URL` — URL publique canonique du site (`https://deava.store` en production), utilisée pour les liens canoniques, Open Graph, `sitemap.xml` et `robots.txt`.
- `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`, `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` — config de l'app web Firebase (publique par design).
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — **côté serveur uniquement** ; le secret ne doit jamais être exposé au navigateur.
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` — copie publique facultative du cloud name pour les URL d'images.
- `FIREBASE_SERVICE_ACCOUNT`, `SMTP_USER`, `SMTP_PASS`, `ORDER_NOTIFY_TO` (et optionnels `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`) — **côté serveur uniquement**, pour l'email d'alerte de nouvelle commande envoyé par `POST /api/orders/notify` (voir `frontend/README.md`).

Les variables sont configurées dans le projet Vercel pour production, preview et development. Voir [`frontend/README.md`](frontend/README.md) pour le détail de la signature Cloudinary et [`backend/README.md`](backend/README.md) pour les règles Firebase.

## Déploiement

- **Vercel** : projet `deavastore` lié à ce dépôt GitHub (`rh0kzy/DeavaStore`), domaine de production https://deava.store (`www.deava.store` redirige en 308 vers l'apex) et URL Vercel https://deavastore.vercel.app . Chaque push sur `main` déclenche un déploiement de production ; les PR génèrent des previews.
- **Règles Firebase** : déployées séparément depuis `backend/` avec la Firebase CLI (`firebase deploy --only firestore:rules,storage`). Leur déploiement ne nécessite pas de redéployer l'app Vercel.
- **CI GitHub Actions** : `.github/workflows/ci.yml` exécute typecheck, tests et build sur les push `main` et les PR. `.github/dependabot.yml` propose des mises à jour npm hebdomadaires pour `frontend/` et `backend/`.

## Contexte et historique

Note Obsidian de suivi du projet : `/home/aymen/Documents/Obsidian/DeavaStore/description.md` (et l'audit complet `audit-complet-projet.md` dans le même dossier).
