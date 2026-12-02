import type { Metadata } from "next";
import SellerStorefrontClient from "./SellerStorefrontClient";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://jawa-market.duckdns.org";
const API_GATEWAY_URL = process.env.API_GATEWAY_URL || "http://localhost:8080";

async function fetchVendorMeta(vendorId: string) {
  try {
    const res = await fetch(`${API_GATEWAY_URL}/api/v1/vendors/${vendorId}`, {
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
  params: Promise<{ vendorId: string }>;
}): Promise<Metadata> {
  const { vendorId } = await params;
  const v = await fetchVendorMeta(vendorId);
  if (!v?.storeName) {
    return {
      title: "Seller Storefront",
      description: "Browse products from this independent seller.",
    };
  }

  const desc = (v.description || `Shop verified products from ${v.storeName} on Multi-Vendor Marketplace.`).slice(0, 160);
  return {
    title: v.storeName,
    description: desc,
    openGraph: {
      title: `${v.storeName} — Multi-Vendor Marketplace`,
      description: desc,
      url: `${SITE_URL}/store/${vendorId}`,
      type: "website",
    },
  };
}

export default function SellerStorefrontPage() {
  return <SellerStorefrontClient />;
}
