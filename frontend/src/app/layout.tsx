import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Deava — Jewelry for every version of you",
  description: "Handmade and curated gothic jewelry, watches and accessories. Delivery across Algeria.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#291119" }],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <CartProvider>
            <div className="promo">Free delivery over 8,000 DA · Delivery in 3–7 days across Algeria</div>
            <Header />
            {children}
            <footer><div className="wrap">© Deava · Aesthetic store, Algeria · <a href="https://www.instagram.com/deava.store/" target="_blank" rel="noopener">@deava.store</a></div></footer>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
