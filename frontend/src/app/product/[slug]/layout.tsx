import type { Metadata } from "next";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Product } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  let product: Product | null = null;
  try {
    const snap = await getDoc(doc(db(), "products", slug));
    if (snap.exists()) product = snap.data() as Product;
  } catch {
    // The client page renders the error state; metadata stays generic.
  }
  if (!product) return { title: "Product", robots: { index: false } };
  const description = product.description || "Discover this piece from Deava's jewelry collection.";
  return {
    title: product.name,
    description: description.slice(0, 160),
    alternates: { canonical: `/product/${slug}` },
    openGraph: {
      title: product.name,
      description,
      images: product.imageUrls?.[0] ? [product.imageUrls[0]] : ["/images/hero-necklace.png"],
    },
  };
}

export default function ProductLayout({ children }: { children: React.ReactNode }) {
  return children;
}
