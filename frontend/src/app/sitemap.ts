import type { MetadataRoute } from "next";

export const dynamic = "force-dynamic";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://jawa-market.duckdns.org";
const API_GATEWAY_URL = process.env.API_GATEWAY_URL || "http://localhost:8080";

async function safeJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${SITE_URL}/seetu`, lastModified: now, changeFrequency: "weekly", priority: 0.7 },
    { url: `${SITE_URL}/sell`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
  ];

  const [productsRes, vendorsRes] = await Promise.all([
    safeJson<any>(`${API_GATEWAY_URL}/api/v1/products/keyset?limit=200`),
    safeJson<any>(`${API_GATEWAY_URL}/api/v1/vendors?status=ACTIVE&size=200`),
  ]);

  const products: any[] = Array.isArray(productsRes)
    ? productsRes
    : Array.isArray(productsRes?.data)
      ? productsRes.data
      : [];

  for (const p of products) {
    if (p?.id) {
      entries.push({
        url: `${SITE_URL}/product/${p.id}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.8,
      });
    }
  }

  const vendors: any[] = Array.isArray(vendorsRes?.content)
    ? vendorsRes.content
    : Array.isArray(vendorsRes?.data?.content)
      ? vendorsRes.data.content
      : Array.isArray(vendorsRes)
        ? vendorsRes
        : [];

  for (const v of vendors) {
    if (v?.id) {
      entries.push({
        url: `${SITE_URL}/store/${v.id}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
