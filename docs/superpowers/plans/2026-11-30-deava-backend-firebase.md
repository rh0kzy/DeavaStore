# DeavaStore Backend Complet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer la boutique statique par une app Next.js connectée à Firebase (catalogue, comptes, commandes, stock, admin).

**Architecture:** App Next.js dans `frontend/`, Firebase JS SDK côté client, données Firestore, Auth email/mot de passe, Storage pour les photos, règles de sécurité dans `backend/`. Vercel reste l'hébergeur.

**Tech Stack:** Next.js (App Router), React 19, TypeScript, Firebase JS SDK v12, CSS Modules, Vitest.

**Spec:** `docs/superpowers/specs/2026-11-30-deava-backend-firebase-design.md`

## Global Constraints

- Design visuel existant conservé : fond sombre, grenat, typographies Cormorant Garamond / Pinyon Script / DM Sans.
- Prix en DA, livraison gratuite à partir de 8 000 DA, sinon 600 DA ; 8 wilayas (Alger, Oran, Constantine, Blida, Sétif, Annaba, Tizi Ouzou, Béjaïa).
- Le client ne peut pas annuler une commande `pending` ; seul l'admin change les statuts, sans re-crédit du stock.
- Aucune clé Firebase commitée : configuration via `NEXT_PUBLIC_FIREBASE_*`.
- Panier en `localStorage`, données serveur uniquement dans Firestore.

## Review Focus

- Stock insuffisant au checkout : la commande ne doit pas être créée et le stock ne doit pas passer sous zéro.
- Utilisateur non connecté tentant de commander : redirection vers la connexion, aucune écriture Firestore.
- Client tentant de lire/modifier une commande d'un autre client : rules Firestore le refusent.
- Client tentant d'écrire un produit ou de passer une commande `confirmed` : rules le refusent.
- Photos manquantes ou Storage indisponible : image de repli, pas de page cassée.

---

### Task 1: Scaffold Next.js et design system

**Files:** Create `frontend/package.json`, `frontend/tsconfig.json`, `frontend/next.config.ts`, `frontend/src/app/layout.tsx`, `frontend/src/app/globals.css`, `frontend/src/app/page.tsx`.

- [ ] **Step 1:** Créer le projet Next.js minimal (App Router, TypeScript, CSS global) avec scripts `dev`, `build`, `test`.
- [ ] **Step 2:** Reporter les tokens CSS et le style du hero actuel dans `globals.css`.
- [ ] **Step 3:** Vérifier `npm run build` dans `frontend/`.
- [ ] **Step 4:** Commit.

### Task 2: Configuration Firebase et types

**Files:** Create `frontend/src/lib/firebase.ts`, `frontend/src/lib/types.ts`, `frontend/.env.example`, `backend/firestore.rules`, `backend/storage.rules`, `backend/firebase.json`.

- [ ] **Step 1:** Écrire `initFirebase()` utilisant `NEXT_PUBLIC_FIREBASE_*` avec garde contre double initialisation.
- [ ] **Step 2:** Définir les types `Product`, `UserProfile`, `Order`, `OrderStatus`, `CartItem`.
- [ ] **Step 3:** Écrire les rules Firestore/Storage selon la spec (admin via `admins/{uid}`, stock transactionnel).
- [ ] **Step 4:** Vérifier TypeScript (`npx tsc --noEmit`) et commit.

### Task 3: Catalogue et fiche produit

**Files:** Create `frontend/src/lib/products.ts`, `frontend/src/app/shop/page.tsx`, `frontend/src/app/product/[slug]/page.tsx`, composants associés.

- [ ] **Step 1:** Repository Firestore `getProducts()`, `getProductBySlug()` avec gestion de collection vide.
- [ ] **Step 2:** Page catalogue avec filtres catégorie, tri prix, recherche et états vide/chargement.
- [ ] **Step 3:** Page produit avec photos, stock, prix et bouton ajout panier.
- [ ] **Step 4:** Tester le rendu avec des produits factices ; commit.

### Task 4: Panier et authentification

**Files:** Create `frontend/src/context/CartContext.tsx`, `frontend/src/context/AuthContext.tsx`, `frontend/src/app/login/page.tsx`, `frontend/src/app/register/page.tsx`, composant `Header`.

- [ ] **Step 1:** Panier localStorage (ajout, quantité, suppression, total, livraison 600 DA / gratuit > 8 000 DA).
- [ ] **Step 2:** Auth Firebase email/mot de passe avec création du document `users/{uid}` à l'inscription.
- [ ] **Step 3:** Header avec recherche, compte et panier ; états connecté/déconnecté.
- [ ] **Step 4:** Vérifier build et commit.

### Task 5: Commande et historique

**Files:** Create `frontend/src/app/checkout/page.tsx`, `frontend/src/app/orders/page.tsx`, `frontend/src/lib/orders.ts`.

- [ ] **Step 1:** `createOrder()` : transaction Firestore lisant les produits, vérifiant le stock, créant `orders/{id}` avec statut `pending` et décrémentant `products/{id}.stock`.
- [ ] **Step 2:** Formulaire de commande prérempli depuis `users/{uid}`, validation des 8 wilayas et du numéro algérien.
- [ ] **Step 3:** Page historique avec lecture des seules commandes de l'utilisateur.
- [ ] **Step 4:** Tests unitaires du calcul du total et du refus si stock insuffisant ; commit.

### Task 6: Espace admin

**Files:** Create `frontend/src/app/admin/page.tsx`, `frontend/src/app/admin/products/page.tsx`, `frontend/src/app/admin/orders/page.tsx`, `frontend/src/lib/admin.ts`.

- [ ] **Step 1:** Garde `requireAdmin()` lisant `admins/{uid}` et redirigeant les non-admin.
- [ ] **Step 2:** CRUD produits avec upload des photos vers Storage.
- [ ] **Step 3:** Liste des commandes et changement de statut (admin seulement).
- [ ] **Step 4:** Vérifier build et commit.

### Task 7: Seed et déploiement

**Files:** Create `backend/seed.mjs`, `frontend/README.md`, modification de `docs/.../description.md`.

- [ ] **Step 1:** Script de seed lisant l'ancien `index.html` pour importer 10 produits et 18 photos dans Firestore/Storage (exécution manuelle, une seule fois).
- [ ] **Step 2:** Documenter les variables d'environnement et le bootstrap du premier admin.
- [ ] **Step 3:** Configurer les variables Vercel et vérifier le déploiement.
- [ ] **Step 4:** Commit final.
