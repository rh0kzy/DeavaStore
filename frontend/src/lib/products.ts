"use client";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "./firebase";
import { readColors } from "./colors";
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
    colors: readColors(data.colors),
    createdAt: Number(data.createdAt ?? 0),
    nameFr: data.nameFr ? String(data.nameFr) : undefined,
    descriptionFr: data.descriptionFr ? String(data.descriptionFr) : undefined,
    specsFr: Array.isArray(data.specsFr) ? data.specsFr.map(String) : undefined,
    tagFr: data.tagFr ? String(data.tagFr) : undefined,
  };
}

export async function getProducts(): Promise<Product[]> {
  const snap = await getDocs(query(collection(db(), "products"), where("active", "==", true)));
  return snap.docs.map(d => toProduct(d.id, d.data() as Record<string, unknown>));
}

/** Admin listing: includes inactive products too. */
export async function getAllProducts(): Promise<Product[]> {
  const snap = await getDocs(collection(db(), "products"));
  return snap.docs.map(d => toProduct(d.id, d.data() as Record<string, unknown>));
}

/** Live admin listing of every product, including inactive ones. */
export function subscribeAllProducts(
  onChange: (products: Product[]) => void,
  onError?: (error: Error) => void,
): Unsubscribe {
  return onSnapshot(collection(db(), "products"), snap => {
    onChange(snap.docs.map(d => toProduct(d.id, d.data() as Record<string, unknown>)));
  }, error => onError?.(error as Error));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const snap = await getDoc(doc(db(), "products", slug));
  return snap.exists() ? toProduct(snap.id, snap.data() as Record<string, unknown>) : null;
}

/** Build a Firestore-safe document (undefined fields are omitted, never written). */
export function productDocument(input: Omit<Product, "id">, now: number = Date.now()): Record<string, unknown> {
  const data: Record<string, unknown> = {
    name: input.name,
    slug: input.slug,
    category: input.category,
    price: input.price,
    description: input.description,
    specs: input.specs,
    imageUrls: input.imageUrls,
    stock: input.stock,
    active: input.active,
    createdAt: input.createdAt || now,
    updatedAt: now,
  };
  if (input.oldPrice !== undefined) data.oldPrice = input.oldPrice;
  if (input.tag !== undefined && input.tag !== "") data.tag = input.tag;
  if (input.colors && input.colors.length > 0) {
    data.colors = input.colors.map(color => (
      color.hex ? { name: color.name, hex: color.hex } : { name: color.name }
    ));
  }
  // French variants are optional: only persist them when actually filled.
  if (input.nameFr !== undefined && input.nameFr !== "") data.nameFr = input.nameFr;
  if (input.descriptionFr !== undefined && input.descriptionFr !== "") data.descriptionFr = input.descriptionFr;
  if (input.specsFr !== undefined && input.specsFr.length > 0) data.specsFr = input.specsFr;
  if (input.tagFr !== undefined && input.tagFr !== "") data.tagFr = input.tagFr;
  return data;
}

/** Create or update a product; doc id is always the slug. Refuses to overwrite a different product. */
export async function saveProduct(input: Omit<Product, "id">, previousSlug?: string): Promise<void> {
  await runTransaction(db(), async tx => {
    const nextRef = doc(db(), "products", input.slug);
    const existing = await tx.get(nextRef);
    if (existing.exists() && input.slug !== previousSlug) {
      throw new Error(`A product already uses the slug "${input.slug}". Choose another slug.`);
    }
    tx.set(nextRef, productDocument(input));
    // Renaming the slug changes the doc id: write and delete in one transaction.
    if (previousSlug && previousSlug !== input.slug) {
      tx.delete(doc(db(), "products", previousSlug));
    }
  });
}

export async function deleteProduct(slug: string): Promise<void> {
  await deleteDoc(doc(db(), "products", slug));
}

/** URL-friendly slug from a product name (accents folded). */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function formatPrice(n: number): string {
  return n.toLocaleString("en-US").replace(/,/g, " ") + " DA";
}
