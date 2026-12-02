import type { MetadataRoute } from "next";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://20.198.121.217:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/product/", "/store/", "/info/", "/seetu", "/sell"],
        disallow: ["/admin/", "/vendor/", "/checkout", "/orders", "/wishlist", "/api/", "/api-internal/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
