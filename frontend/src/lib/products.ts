import { collection, getDocs, doc, getDoc, query, where } from "firebase/firestore";
import { db } from "./firebase";
import type { Product } from "./types";

function toProduct(id: string, data: Record<string, unknown>): Product {
  return {
    id,
    name: String(data.name ?? ""),
    slug: String(data.slug ?? id),
    category: data.category as Product["category"],
    price: Number(data.price ?? 0),
    oldPrice: data.oldPrice ? Number(data.oldPrice) : undefined,
    tag: data.tag ? String(data.tag) : undefined,
    description: String(data.description ?? ""),
    specs: Array.isArray(data.specs) ? data.specs.map(String) : [],
    imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls.map(String) : [],
    stock: Number(data.stock ?? 0),
    active: data.active !== false,
    createdAt: Number(data.createdAt ?? 0),
  };
}

export async function getProducts(): Promise<Product[]> {
  const snap = await getDocs(query(collection(db(), "products"), where("active", "==", true)));
  return snap.docs.map(d => toProduct(d.id, d.data() as Record<string, unknown>));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const snap = await getDoc(doc(db(), "products", slug));
  return snap.exists() ? toProduct(snap.id, snap.data() as Record<string, unknown>) : null;
}

export function formatPrice(n: number): string {
  return n.toLocaleString("en-US").replace(/,/g, " ") + " DA";
}
