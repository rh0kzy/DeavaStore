import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "The collection",
  description: "Shop handmade and curated gothic jewelry, watches and accessories from Deava. Delivery across Algeria.",
  alternates: { canonical: "/shop", languages: { en: "/shop", fr: "/shop?lang=fr" } },
};

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
