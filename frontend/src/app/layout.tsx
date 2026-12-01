import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Cormorant_Garamond, DM_Sans, Pinyon_Script } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/context/CartContext";
import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import PublicChrome from "@/components/PublicChrome";
import SiteFooter from "@/components/SiteFooter";
import PwaRegistrar from "@/components/PwaRegistrar";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-serif",
});
const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-sans",
});
const pinyon = Pinyon_Script({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  variable: "--font-script",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://deavastore.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Deava — Jewelry for every version of you",
    template: "%s | Deava",
  },
  description: "Handmade and curated gothic jewelry, watches and accessories. Delivery across Algeria.",
  applicationName: "Deava",
  alternates: {
    canonical: "/",
    languages: { en: "/", fr: "/?lang=fr" },
  },
  openGraph: {
    type: "website",
    // Static metadata cannot read localStorage on the server: EN is the
    // crawlable default; FR UI text is applied client-side after hydration.
    locale: "en_US",
    url: siteUrl,
    siteName: "Deava",
    title: "Deava — Jewelry for every version of you",
    description: "Handmade and curated gothic jewelry, watches and accessories. Delivery across Algeria.",
    images: [{ url: "/images/hero-necklace.png", width: 1200, height: 630, alt: "Deava jewelry" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Deava — Jewelry for every version of you",
    description: "Handmade and curated gothic jewelry, watches and accessories. Delivery across Algeria.",
    images: ["/images/hero-necklace.png"],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Deava",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/icons/icon-192x192.png",
    apple: "/icons/apple-touch-icon.png",
    other: [{ rel: "mask-icon", url: "/icons/mask-icon.svg", color: "#0b090c" }],
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b090c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${dmSans.variable} ${pinyon.variable}`}>
      <head>
        {/* Set the effective language before hydration to avoid a flash of the wrong lang. */}
        <script dangerouslySetInnerHTML={{ __html: "try{var l=localStorage.getItem('deava-lang');if(l==='fr'||l==='en')document.documentElement.lang=l}catch(e){}" }} />
      </head>
      <body>
        <AuthProvider>
          <PwaRegistrar />
          <LanguageProvider>
            <CartProvider>
              <PublicChrome />
              {children}
              <SiteFooter />
            </CartProvider>
          </LanguageProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
