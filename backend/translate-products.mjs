// Idempotent migration: adds/updates ONLY the French display fields
// (nameFr, descriptionFr, specsFr, tagFr) on the 10 Firestore products.
// Never touches price, stock, name, slug, category or any other field.
//
// This is required for the French UI to show translated product data in
// production: Firestore already holds the products, so seed.mjs skips them.
// It uses the same credentials as seed.mjs; the caller must be authorised to
// write products (see firestore.rules — use the Admin SDK, which bypasses
// client rules). Not run automatically; run it once after deploying the FR UI.
//
// Environment:
//   FIREBASE_PROJECT_ID        (required) Firebase project id
//   GOOGLE_APPLICATION_CREDENTIALS (or ./serviceAccount.json) service account
//
// Usage: cd backend && GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json node translate-products.mjs
import { readFile } from "node:fs/promises";
import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("Set FIREBASE_PROJECT_ID");

let credential;
try {
  credential = cert(JSON.parse(await readFile(new URL("./serviceAccount.json", import.meta.url), "utf8")));
} catch {
  credential = applicationDefault();
}

initializeApp({ credential, projectId });
const db = getFirestore();

// Keep in sync with the 10 products in seed.mjs. Keyed by Firestore doc id,
// which equals the slug (see placeOrder()).
const translations = {
  "garnet-locket-necklace": {
    nameFr: "Collier médaillon grenat",
    tagFr: "La pièce du soir",
    descriptionFr: "Une pierre rouge grenat ovale sertie dans un filigrane d'argent ancien, sur une fine chaîne.",
    specsFr: ["Ton argent, sans nickel", "Chaîne 45 cm + 5 cm de rallonge", "Pièce unique"],
  },
  "silver-wing-choker": {
    nameFr: "Choker ailes d'argent",
    descriptionFr: "De délicates ailes en cristal posées sur la clavicule. Se superbe à merveille avec de la dentelle.",
    specsFr: ["Détails en cristal", "Chaîne 40 cm + 6 cm de rallonge", "Léger à porter"],
  },
  "velvet-ribbon-cameo": {
    nameFr: "Camée ruban de velours",
    descriptionFr: "Un ruban de velours noir rehaussé d'un camée rose poudré, avec fermoir ajustable.",
    specsFr: ["Bande de velours", "Convient aux cous de 32 à 38 cm", "Fait main"],
  },
  "antique-pocket-watch-pendant": {
    nameFr: "Pendentif montre gousset ancienne",
    descriptionFr: "Une montre gousset en bronze à chiffres romains, suspendue à une longue chaîne. Mouvement au quartz en état de marche.",
    specsFr: ["Mouvement au quartz", "Chaîne de 80 cm", "Pile incluse"],
  },
  "black-roman-pocket-watch": {
    nameFr: "Montre gousset noire à chiffres romains",
    descriptionFr: "Boîtier noir mat, chiffres argentés et cadran ouvert au charme vintage.",
    specsFr: ["Mouvement au quartz", "Chaîne de 80 cm", "Coffret cadeau"],
  },
  "star-bag-charm-set": {
    nameFr: "Lot de porte-bonheur étoiles",
    descriptionFr: "Une étoile métallique bombée et des cœurs à pois, à accrocher à un sac, des clés ou une ceinture.",
    specsFr: ["Lot de 5 charmes", "Mousqueton en métal", "Faux cuir"],
  },
  "winged-hair-stick": {
    nameFr: "Barrette à cheveux ailes",
    descriptionFr: "Une barrette en argent ancien ornée d'une aile plumée, glissée dans les chignons et les torsades.",
    specsFr: ["Métal, 11 cm", "Tient les cheveux épais", "Finition vintage"],
  },
  "studded-lilac-shoulder-bag": {
    nameFr: "Sac épaule lilas clouté",
    tagFr: "Nouveau",
    descriptionFr: "Un faux cuir souple teinté en lilas poudré, relevé de clous, d'une boucle et de pochettes zippées.",
    specsFr: ["Faux cuir", "32 × 22 cm", "Fermeture zippée, 3 poches"],
  },
  "black-studded-bag": {
    nameFr: "Sac noir clouté",
    descriptionFr: "La même silhouette souple, en noir avec des finitions argentées.",
    specsFr: ["Faux cuir", "32 × 22 cm", "Fermeture zippée, 3 poches"],
  },
  "three-skulls-belt": {
    nameFr: "Ceinture aux trois crânes",
    descriptionFr: "Une ceinture noire cloutée, fermée par une boucle à trois crânes « ne pas voir le mal ».",
    specsFr: ["Bracelet en cuir véritable", "Tailles S / M / L", "Boucle en métal"],
  },
};

let updated = 0;
let missing = 0;
for (const [id, fields] of Object.entries(translations)) {
  const ref = db.collection("products").doc(id);
  const snap = await ref.get();
  if (!snap.exists) {
    missing++;
    console.warn("missing product (skipped)", id);
    continue;
  }
  // Only the four French fields; every other product field is left untouched.
  await ref.update({ ...fields, updatedAt: Date.now() });
  updated++;
  console.log("translated", id);
}
console.log("done — updated:", updated, "missing:", missing);
