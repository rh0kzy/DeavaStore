import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "https://deava.store";
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/admin", "/login", "/api/", "/checkout"] },
    ],
    sitemap: `${base}/sitemap.xml`,
  };
}
