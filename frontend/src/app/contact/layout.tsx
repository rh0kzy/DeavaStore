import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact | Deava",
  description: "Reach Deava on WhatsApp for questions and order follow-up.",
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
