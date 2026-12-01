import type { Metadata } from "next";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
type FirestoreProduct = { name: string; description: string; descriptionFr?: string; nameFr?: string; imageUrls?: string[] };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  let product: FirestoreProduct | null = null;
  try {
    const snap = await getDoc(doc(db(), "products", slug));
    if (snap.exists()) product = snap.data() as FirestoreProduct;
  } catch {
    // The client page renders the error state; metadata stays generic.
  }
  if (!product) return { title: "Product", robots: { index: false } };
  const description = product.descriptionFr || product.description || "Discover this piece from Deava's jewelry collection.";
  const fallbackDescription = "Découvrez cette pièce de la collection de bijoux Deava.";
  return {
    title: product.nameFr || product.name,
    description: description.slice(0, 160),
    alternates: { canonical: `/product/${slug}`, languages: { en: `/product/${slug}`, fr: `/product/${slug}?lang=fr` } },
    openGraph: {
      title: product.nameFr || product.name,
      description: description || fallbackDescription,
      images: product.imageUrls?.[0] ? [product.imageUrls[0]] : ["/images/hero-necklace.png"],
    },
  };
}

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return children;
}
