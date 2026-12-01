import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Place your Deava order with delivery across Algeria. Cash on delivery.",
  robots: { index: false, follow: false },
};

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
