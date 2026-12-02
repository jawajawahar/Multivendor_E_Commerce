import type { Metadata } from "next";
import ProductDetailClient from "./ProductDetailClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://jawa-market.duckdns.org";
const API_GATEWAY_URL = process.env.API_GATEWAY_URL || "http://localhost:8080";

async function fetchProductMeta(id: string) {
  try {
    const res = await fetch(`${API_GATEWAY_URL}/api/v1/products/${id}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? json ?? null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const p = await fetchProductMeta(id);
  if (!p?.name) {
    return {
      title: "Product Details",
      description: "Browse verified electronics from independent stores.",
    };
  }

  const price = typeof p.price === "number" ? `LKR ${p.price.toLocaleString("en-US")}` : "";
  const title = price ? `${p.name} — ${price}` : p.name;
  const desc = (p.description || "Available on Multi-Vendor Marketplace.").slice(0, 160);
  const rawImg = Array.isArray(p.imageUrls) && p.imageUrls.length > 0 ? p.imageUrls[0] : null;
  const imageUrl =
    rawImg && typeof rawImg === "string"
      ? rawImg.startsWith("http")
        ? rawImg
        : `${SITE_URL}${rawImg.startsWith("/") ? "" : "/"}${rawImg}`
      : undefined;

  return {
    title,
    description: desc,
    openGraph: {
      title,
      description: desc,
      url: `${SITE_URL}/product/${id}`,
      type: "website",
      ...(imageUrl ? { images: [{ url: imageUrl, alt: p.name }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description: desc,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export default function ProductPage() {
  return <ProductDetailClient />;
}
