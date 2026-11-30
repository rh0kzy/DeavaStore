// One-time seed: imports the 10 products and their photos from the old static site.
// Run after creating the Firebase project and placing a service account key at backend/serviceAccount.json.
// Usage: cd backend && npm install && GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json npm run seed
import { readFile, readdir } from "node:fs/promises";
import { initializeApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("Set FIREBASE_PROJECT_ID");

const serviceAccount = JSON.parse(await readFile(new URL("./serviceAccount.json", import.meta.url), "utf8"));
initializeApp({ credential: cert(serviceAccount), projectId, storageBucket: process.env.FIREBASE_STORAGE_BUCKET || projectId + ".appspot.com" });
const db = getFirestore();
const bucket = getStorage().bucket();

const products = [
  { id: "garnet-locket", name: "Garnet Locket Necklace", slug: "garnet-locket-necklace", category: "Necklaces", price: 2400, oldPrice: 3000, tag: "Tonight's drop", description: "Oval garnet-red stone set in antique silver filigree on a fine chain.", specs: ["Silver-tone, nickel free", "Chain 45 cm + 5 cm extender", "One of a kind"], stock: 12 },
  { id: "silver-wing-choker", name: "Silver Wing Choker", slug: "silver-wing-choker", category: "Necklaces", price: 1800, description: "Delicate crystal wings that sit at the collarbone. Layers well with lace.", specs: ["Crystal accents", "Chain 40 cm + 6 cm extender", "Lightweight"], stock: 15 },
  { id: "velvet-cameo", name: "Velvet Ribbon Cameo", slug: "velvet-ribbon-cameo", category: "Necklaces", price: 1500, description: "Black velvet ribbon with a rose-pink cameo stone. Adjustable clasp.", specs: ["Velvet band", "Fits 32–38 cm necks", "Handmade"], stock: 20 },
  { id: "antique-pocket-watch", name: "Antique Pocket Watch Pendant", slug: "antique-pocket-watch-pendant", category: "Pocket watches", price: 3200, tag: "Low stock", description: "Bronze pocket watch on a long chain with Roman numerals. Working quartz movement.", specs: ["Quartz movement", "Chain 80 cm", "Battery included"], stock: 3 },
  { id: "black-pocket-watch", name: "Black Roman Pocket Watch", slug: "black-roman-pocket-watch", category: "Pocket watches", price: 3400, description: "Matte black case, silver numerals and a vintage open face.", specs: ["Quartz movement", "Chain 80 cm", "Gift box"], stock: 8 },
  { id: "star-charms", name: "Star Bag Charm Set", slug: "star-bag-charm-set", category: "Charms & clips", price: 1200, description: "Metallic puffed star with polka dot hearts. Clips to bags, keys or belt loops.", specs: ["Set of 5 charms", "Metal clasp", "Faux leather"], stock: 25 },
  { id: "winged-hair-stick", name: "Winged Hair Stick", slug: "winged-hair-stick", category: "Charms & clips", price: 1600, description: "Antique silver barrette with feather wing and a slide pin for buns and twists.", specs: ["Metal, 11 cm", "Holds thick hair", "Vintage finish"], stock: 14 },
  { id: "lilac-bag", name: "Studded Lilac Shoulder Bag", slug: "studded-lilac-shoulder-bag", category: "Bags", price: 6800, tag: "New", description: "Soft faux leather in dusty lilac with studs, buckle and zip pockets.", specs: ["Faux leather", "32 × 22 cm", "Zip closure, 3 pockets"], stock: 6 },
  { id: "black-bag", name: "Black Studded Bag", slug: "black-studded-bag", category: "Bags", price: 6800, description: "The same slouchy shape in black with silver hardware.", specs: ["Faux leather", "32 × 22 cm", "Zip closure, 3 pockets"], stock: 9 },
  { id: "skulls-belt", name: "Three Skulls Belt", slug: "three-skulls-belt", category: "Belts", price: 3900, description: "Black studded belt with a see no evil skull buckle.", specs: ["Real leather strap", "Sizes S / M / L", "Metal buckle"], stock: 11 },
];

const photos = (await readdir(new URL("../images/", import.meta.url))).filter(f => f.endsWith(".jpg") && !f.startsWith("look-"));
for (const p of products) {
  const local = new URL("../images/" + p.id + ".jpg", import.meta.url);
  let imageUrl = "";
  try {
    const file = await readFile(local);
    const destination = "products/" + p.id + ".jpg";
    await bucket.file(destination).save(file, { contentType: "image/jpeg" });
    await bucket.file(destination).makePublic();
    imageUrl = "https://storage.googleapis.com/" + bucket.name + "/" + destination;
  } catch { imageUrl = ""; }
  await db.collection("products").doc(p.slug).set({ ...p, imageUrls: imageUrl ? [imageUrl] : [], active: true, createdAt: Date.now() });
  console.log("seeded", p.slug);
}
console.log("done", products.length, "products");
