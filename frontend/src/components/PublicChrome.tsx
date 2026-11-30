"use client";
import { usePathname } from "next/navigation";
import Header from "./Header";

export default function PublicChrome() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <>
      <div className="promo">Free delivery over 8,000 DA · Delivery in 3–7 days across Algeria</div>
      <Header />
    </>
  );
}
