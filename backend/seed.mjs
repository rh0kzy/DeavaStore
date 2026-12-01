// One-time, IDEMPOTENT seed: imports the 10 products and their photos from the
// old static site. Existing products are never overwritten.
//
// Environment:
//   FIREBASE_PROJECT_ID        (required) Firebase project id
//   FIREBASE_STORAGE_BUCKET    (optional) defaults to <project>.appspot.com
//   GOOGLE_APPLICATION_CREDENTIALS (or ./serviceAccount.json) service account
//
// Usage: cd backend && npm install && GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json npm run seed
import { readFile, readdir } from "node:fs/promises";
import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("Set FIREBASE_PROJECT_ID");

let credential;
try {
  credential = cert(JSON.parse(await readFile(new URL("./serviceAccount.json", import.meta.url), "utf8")));
} catch {
  // Fall back to GOOGLE_APPLICATION_CREDENTIALS / application default.
  credential = applicationDefault();
}

initializeApp({
  credential,
  projectId,
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET || projectId + ".appspot.com",
});
const db = getFirestore();
const bucket = getStorage().bucket();

// NOTE: `id` and `slug` MUST stay equal. placeOrder() uses product.id as the
// Firestore document id (products/{id}); the rules resolve prices via that id.
const products = [
  { id: "garnet-locket-necklace", name: "Garnet Locket Necklace", nameFr: "Collier médaillon grenat", category: "Necklaces", price: 2400, oldPrice: 3000, tag: "Tonight's drop", tagFr: "La pièce du soir", description: "Oval garnet-red stone set in antique silver filigree on a fine chain.", descriptionFr: "Une pierre rouge grenat ovale sertie dans un filigrane d'argent ancien, sur une fine chaîne.", specs: ["Silver-tone, nickel free", "Chain 45 cm + 5 cm extender", "One of a kind"], specsFr: ["Ton argent, sans nickel", "Chaîne 45 cm + 5 cm de rallonge", "Pièce unique"], stock: 12, image: "garnet-locket.jpg" },
  { id: "silver-wing-choker", name: "Silver Wing Choker", nameFr: "Choker ailes d'argent", category: "Necklaces", price: 1800, description: "Delicate crystal wings that sit at the collarbone. Layers well with lace.", descriptionFr: "De délicates ailes en cristal posées sur la clavicule. Se superbe à merveille avec de la dentelle.", specs: ["Crystal accents", "Chain 40 cm + 6 cm extender", "Lightweight"], specsFr: ["Détails en cristal", "Chaîne 40 cm + 6 cm de rallonge", "Léger à porter"], stock: 15, image: "silver-wing-choker.jpg" },
  { id: "velvet-ribbon-cameo", name: "Velvet Ribbon Cameo", nameFr: "Camée ruban de velours", category: "Necklaces", price: 1500, description: "Black velvet ribbon with a rose-pink cameo stone. Adjustable clasp.", descriptionFr: "Un ruban de velours noir rehaussé d'un camée rose poudré, avec fermoir ajustable.", specs: ["Velvet band", "Fits 32–38 cm necks", "Handmade"], specsFr: ["Bande de velours", "Convient aux cous de 32 à 38 cm", "Fait main"], stock: 20, image: "velvet-cameo.jpg" },
  { id: "antique-pocket-watch-pendant", name: "Antique Pocket Watch Pendant", nameFr: "Pendentif montre gousset ancienne", category: "Necklaces", price: 3200, description: "Bronze pocket watch on a long chain with Roman numerals. Working quartz movement.", descriptionFr: "Une montre gousset en bronze à chiffres romains, suspendue à une longue chaîne. Mouvement au quartz en état de marche.", specs: ["Quartz movement", "Chain 80 cm", "Battery included"], specsFr: ["Mouvement au quartz", "Chaîne de 80 cm", "Pile incluse"], stock: 3, image: "antique-pocket-watch.jpg" },
  { id: "black-roman-pocket-watch", name: "Black Roman Pocket Watch", nameFr: "Montre gousset noire à chiffres romains", category: "Necklaces", price: 3400, description: "Matte black case, silver numerals and a vintage open face.", descriptionFr: "Boîtier noir mat, chiffres argentés et cadran ouvert au charme vintage.", specs: ["Quartz movement", "Chain 80 cm", "Gift box"], specsFr: ["Mouvement au quartz", "Chaîne de 80 cm", "Coffret cadeau"], stock: 8, image: "black-pocket-watch.jpg" },
  { id: "star-bag-charm-set", name: "Star Bag Charm Set", nameFr: "Lot de porte-bonheur étoiles", category: "Keychains", price: 1200, description: "Metallic puffed star with polka dot hearts. Clips to bags, keys or belt loops.", descriptionFr: "Une étoile métallique bombée et des cœurs à pois, à accrocher à un sac, des clés ou une ceinture.", specs: ["Set of 5 charms", "Metal clasp", "Faux leather"], specsFr: ["Lot de 5 charmes", "Mousqueton en métal", "Faux cuir"], stock: 25, image: "star-charms.jpg" },
  { id: "winged-hair-stick", name: "Winged Hair Stick", nameFr: "Barrette à cheveux ailes", category: "Hair accessories", price: 1600, description: "Antique silver barrette with feather wing and a slide pin for buns and twists.", descriptionFr: "Une barrette en argent ancien ornée d'une aile plumée, glissée dans les chignons et les torsades.", specs: ["Metal, 11 cm", "Holds thick hair", "Vintage finish"], specsFr: ["Métal, 11 cm", "Tient les cheveux épais", "Finition vintage"], stock: 14, image: "winged-hair-stick.jpg" },
  { id: "studded-lilac-shoulder-bag", name: "Studded Lilac Shoulder Bag", nameFr: "Sac épaule lilas clouté", category: "Bags", price: 6800, tag: "New", tagFr: "Nouveau", description: "Soft faux leather in dusty lilac with studs, buckle and zip pockets.", descriptionFr: "Un faux cuir souple teinté en lilas poudré, relevé de clous, d'une boucle et de pochettes zippées.", specs: ["Faux leather", "32 × 22 cm", "Zip closure, 3 pockets"], specsFr: ["Faux cuir", "32 × 22 cm", "Fermeture zippée, 3 poches"], stock: 6, image: "lilac-bag.jpg" },
  { id: "black-studded-bag", name: "Black Studded Bag", nameFr: "Sac noir clouté", category: "Bags", price: 6800, description: "The same slouchy shape in black with silver hardware.", descriptionFr: "La même silhouette souple, en noir avec des finitions argentées.", specs: ["Faux leather", "32 × 22 cm", "Zip closure, 3 pockets"], specsFr: ["Faux cuir", "32 × 22 cm", "Fermeture zippée, 3 poches"], stock: 9, image: "black-bag.jpg" },
  { id: "three-skulls-belt", name: "Three Skulls Belt", nameFr: "Ceinture aux trois crânes", category: "Belts", price: 3900, description: "Black studded belt with a see no evil skull buckle.", descriptionFr: "Une ceinture noire cloutée, fermée par une boucle à trois crânes « ne pas voir le mal ».", specs: ["Real leather strap", "Sizes S / M / L", "Metal buckle"], specsFr: ["Bracelet en cuir véritable", "Tailles S / M / L", "Boucle en métal"], stock: 11, image: "skulls-belt.jpg" },
];

const availableImages = new Set(
  (await readdir(new URL("../images/", import.meta.url)))
    .filter(f => f.endsWith(".jpg") && !f.startsWith("look-")),
);

// Delivery tariffs: 'domicile,stopdesk' in DA per wilaya, mirroring
// frontend/src/lib/delivery.ts. 'null' means the option is not served.
const DELIVERY_FEES = {
  'Adrar': '1100,850', 'Chlef': '700,400', 'Laghouat': '800,450',
  'Oum El Bouaghi': '700,450', 'Batna': '700,400', 'Béjaïa': '700,400',
  'Biskra': '700,450', 'Béchar': '1000,750', 'Blida': '500,300',
  'Bouira': '700,400', 'Tamanrasset': '1100,900', 'Tébessa': '800,450',
  'Tlemcen': '700,450', 'Tiaret': '700,400', 'Tizi Ouzou': '700,400',
  'Alger': '400,250', 'Djelfa': '750,450', 'Jijel': '700,400',
  'Sétif': '700,400', 'Saïda': '700,550', 'Skikda': '700,450',
  'Sidi Bel Abbès': '700,400', 'Annaba': '700,450', 'Guelma': '700,500',
  'Constantine': '700,400', 'Médéa': '600,300', 'Mostaganem': '700,400',
  "M'Sila": '700,500', 'Mascara': '700,450', 'Ouargla': '800,500',
  'Oran': '700,400', 'El Bayadh': '900,500', 'Illizi': '1200,1100',
  'Bordj Bou Arréridj': '700,500', 'Boumerdès': '600,300',
  'El Tarf': '700,450', 'Tindouf': '1300,850', 'Tissemsilt': '700,400',
  'El Oued': '700,550', 'Khenchela': '700,450', 'Souk Ahras': '700,400',
  'Tipaza': '600,400', 'Mila': '700,400', 'Aïn Defla': '700,400',
  'Naâma': '900,650', 'Aïn Témouchent': '700,450', 'Ghardaïa': '800,450',
  'Relizane': '700,400', 'Timimoun': '1000,750',
  'Bordj Badji Mokhtar': 'null,null', 'Ouled Djellal': '800,600',
  'Béni Abbès': '1200,700', 'In Salah': '1000,1000',
  'In Guezzam': 'null,null', 'Touggourt': '800,550',
  'Djanet': 'null,null', "El M'Ghair": '800,null', 'El Meniaa': '1000,700',
};

const configRef = db.collection("config").doc("delivery");
if (!(await configRef.get()).exists) {
  await configRef.set({ fees: DELIVERY_FEES, updatedAt: Date.now() });
  console.log("seeded config/delivery");
} else {
  console.log("skipped config/delivery (exists)");
}

let created = 0;
let skipped = 0;
for (const { image, ...product } of products) {
  const ref = db.collection("products").doc(product.id);
  // Idempotent: never overwrite an existing product (stock may have moved).
  if ((await ref.get()).exists) {
    skipped++;
    console.log("skipped (exists)", product.id);
    continue;
  }

  let imageUrl = "";
  if (availableImages.has(image)) {
    try {
      const destination = "products/" + product.id + ".jpg";
      await bucket.file(destination).save(
        await readFile(new URL("../images/" + image, import.meta.url)),
        { contentType: "image/jpeg" },
      );
      await bucket.file(destination).makePublic();
      imageUrl = "https://storage.googleapis.com/" + bucket.name + "/" + destination;
    } catch (err) {
      console.warn("image upload failed for", product.id, err);
    }
  }

  const now = Date.now();
  await ref.set({
    ...product,
    slug: product.id,
    imageUrls: imageUrl ? [imageUrl] : [],
    active: true,
    createdAt: now,
    updatedAt: now,
    stockOrderId: null,
  });
  created++;
  console.log("seeded", product.id);
}
console.log("done — created:", created, "skipped:", skipped);
