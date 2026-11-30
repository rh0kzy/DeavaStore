# DeavaStore — backend complet Firebase + migration front-end

Date : 2026-11-30

## Intent

Remplacer le prototype statique `index.html` (checkout factice, données en dur) par une vraie boutique : framework front-end moderne, comptes clients, catalogue et stock dans Firestore, commandes avec statuts, et espace admin protégé. Firebase est la base de données et le fournisseur d'identité ; l'hébergement reste Vercel.

## Goals

- Une boutique Next.js qui conserve l'identité visuelle actuelle (dark gothique, grenat, script « Deava ») et les 18 photos Instagram déjà intégrées.
- Clients : inscription/connexion, panier persistant, commande enregistrée dans Firestore, historique de commandes.
- Admin : connexion, CRUD produits (avec upload photos), gestion du stock, liste des commandes et changement de statut.
- Données et règles de sécurité côté Firebase (aucune donnée modifiable librement par un client non autorisé).
- Déploiement continu sur Vercel via le repo GitHub existant.

## Non-goals / anti-goals

- Pas de paiement en ligne : la commande reste « cash on delivery » confirmée par téléphone.
- Pas de messagerie automatique ni de SMS dans cette version (à brancher plus tard).
- Ne pas rendre le catalogue public en écriture, ne pas stocker de secrets dans le repo.
- Ne pas reproduire l'identité visuelle de lovemarystore.com.

## Constraints

- Repo actuel : `rh0kzy/DeavaStore`, branche `main`, GitHub + intégration Vercel ; projet Vercel `deavastore` (équipe `rh0kzys-projects`).
- Site actuel : un seul `index.html` + `images/` (18 JPEG optimisés, ~2,2 Mo), aucun build.
- MCP Firebase connecté au compte `aymen.belkadi01@gmail.com` ; aucun projet Firebase DeavaStore n'existe encore.
- Firebase restera sur le tiers gratuit (Spark) : pas de Cloud Functions (Blaze) dans cette version.
- Les prix sont en dinars algériens (DA) ; livraison 3–7 jours, 8 wilayas dans la liste actuelle (Alger, Oran, Constantine, Blida, Sétif, Annaba, Tizi Ouzou, Béjaïa). Correction du design : le chiffre 11 était erroné.

## Approaches

1. **Next.js App Router + React 19 + TypeScript (retenu).** Pages produit et catégories indexables (SEO), routes serveur disponibles pour le SEO et les futurs webhooks, écosystème Vercel natif. Coût : réécriture du HTML en composants, plus de structure.
2. **Vite + React + TypeScript (SPA).** Réécriture plus rapide, excellent DX, mais rendu côté client uniquement (faible SEO pour une boutique) et pas de routes serveur.
3. **Conserver le HTML statique + SDK Firebase modulaire.** Changement minimal, mais ce n'est pas un framework et les pages produit ne sont pas indexables.

Choix : approche 1. Les utilisateurs choisissent l'option « backend complet » ; le framework est un appel de l'agent, expliqué ci-dessus.

## Décisions sur le « comment »

### Projet Firebase (à créer via MCP)

- Nouveau projet Firebase `deavastore` (ID à confirmer disponible auprès du MCP, sinon suffixe).
- Services à initialiser : Cloud Firestore, Authentication (email/mot de passe), Storage.
- App web enregistrée via `firebase_create_app`, config récupérée via `firebase_get_sdk_config` et injectée dans Vercel en variables d'environnement `NEXT_PUBLIC_FIREBASE_*` (jamais commitées).
- Pas de Firebase Hosting : Vercel reste l'hébergeur.

### Modèle de données Firestore

- `products/{productId}` : `name`, `slug`, `category`, `price`, `oldPrice?`, `tag?`, `description`, `specs[]`, `imageUrls[]`, `stock` (entier), `active`, `createdAt`, `updatedAt`.
- `users/{uid}` : `email`, `name`, `phone`, `wilaya`, `address`, `role` (`customer`), `createdAt`.
- `admins/{uid}` : `email`, `createdAt` — la présence du document donne le rôle admin (vérifiable dans les rules sans Cloud Functions).
- Bootstrap admin : aucun chemin applicatif ne peut écrire `admins/{uid}`. Le premier compte admin est créé hors bande via la console Firebase / MCP après inscription, en insérant le document avec l'UID du compte choisi. Les règles interdisent ensuite toute écriture sur cette collection.
- `orders/{orderId}` : `customerId`, `customer` (snapshot nom/téléphone), `items[]` (`productId`, `name`, `price`, `qty`), `subtotal`, `delivery`, `total`, `status` (`pending` → `confirmed` → `shipped` → `delivered` ; `cancelled` possible), `wilaya`, `address`, `createdAt`, `updatedAt`.
- Règles : produits lisibles par tous, écriture admin uniquement (sauf décrémentation cadrée ci-dessus) ; commandes lisibles par leur auteur ou admin, création par utilisateur connecté, changement de statut admin uniquement ; profil utilisateur accessible à son propriétaire ; Storage en lecture publique et écriture admin.
- Décision du propriétaire : le client ne peut **pas** annuler une commande `pending`. Seul l'admin peut changer le statut, y compris vers `cancelled`, sans restauration automatique du stock. Cette règle est à appliquer dans les rules Firestore et dans l'UI client.
- Stock : décrémenté lors de la commande dans une transaction Firestore qui crée aussi la commande. Les rules n'autorisent pas l'écriture libre des produits : seule une décrémentation cadrée (même transaction, quantité > 0, stock résultant ≥ 0, aucun autre champ modifié) est tolérée pour un utilisateur authentifié. Le rôle admin garde l'écriture complète. Une validation plus stricte (anti-survente totale) nécessiterait des Cloud Functions et le passage au tiers Blaze : exclu pour l'instant, à réévaluer plus tard.

### Parcours

- Visiteur : catalogue filtrable/triable/recherche, fiche produit avec slug, panier localStorage, galerie Instagram.
- Client : inscription/connexion, formulaire de commande prérempli depuis son profil, création de commande `pending`, historique.
- Admin : `/admin` protégé (vérification du document `admins/{uid}`), tableau de bord commandes, changement de statut, formulaire produit avec upload Storage, gestion du stock.
- Design visuel : tokens CSS existants conservés (couleurs, typographies, radius), composants React + CSS Modules, pas de Tailwind pour éviter une dérive du design.

### Données initiales

- Les 10 produits actuels et leurs photos sont importés dans Firestore/Storage via un script de seed unique (les champs `img` et `PRODUCTS` de l'ancien `index.html` servent de source).
- L'ancien `index.html` est supprimé une fois la migration validée ; `images/` peut rester comme source du seed puis être retiré si Storage devient la source unique.

## Laissé au builder

- Arborescence exacte des composants et noms de fichiers.
- Détail des rules Firestore/Storage (à écrire puis tester).
- Formulaire précis des écrans admin et client, états vides/erreur/chargement.
- Script de seed, commandes npm, variables d'environnement locales (`.env.local` non commité).
- Tests de build et vérification des parcours principaux.
