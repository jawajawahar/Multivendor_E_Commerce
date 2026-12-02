"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { DEFAULT_PLATFORM_SETTINGS, PlatformSettings } from "@/lib/platform-settings";

const COLUMNS = [
  {
    title: "Shop",
    links: [
      { label: "All departments", href: "/" },
      { label: "Search the shop", href: "/?q=" },
    ],
  },
  {
    title: "Your account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Your orders", href: "/orders" },
      { label: "Report a problem with an order", href: "/orders" },
    ],
  },
  {
    title: "Sell",
    links: [
      { label: "Open a store", href: "/sell" },
      { label: "Seller Central", href: "/vendor/dashboard" },
      { label: "Admin console", href: "/admin" },
    ],
  },
];

export function StoreFooter() {
  const [settings, setSettings] = useState<PlatformSettings>(DEFAULT_PLATFORM_SETTINGS);

  useEffect(() => {
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => {
        if (j?.data) setSettings(j.data);
      })
      .catch(() => {});
  }, []);

  const taxText = settings.pricesIncludeTax
    ? `Prices include ${settings.taxLabel}`
    : settings.taxRatePercent > 0
      ? `Prices exclude ${settings.taxLabel} (${settings.taxRatePercent}%)`
      : `Tax (${settings.taxLabel}) calculated at checkout`;

  return (
    <footer className="bg-white border-t border-line mt-20">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4 max-w-xs">
          <Logo size="lg" />
          <p className="text-[15px] text-ink-2 leading-relaxed">
            {settings.storeTagline}
          </p>
          <div className="text-[13px] text-ink-3 space-y-1">
            {settings.supportEmail && <p>Support: {settings.supportEmail}</p>}
            {settings.supportPhone && <p>Helpline: {settings.supportPhone}</p>}
          </div>
        </div>
        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h3 className="font-sans text-[14px] font-bold text-ink mb-3">{col.title}</h3>
            <ul className="space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[15px] text-ink-2 hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-5 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-ink-3">
          <span>© {new Date().getFullYear()} {settings.marketplaceName}</span>
          <span>{taxText}</span>
          <span className="sm:ml-auto flex flex-wrap items-center gap-3">
            <Link href="/info/about" className="hover:text-ink">About</Link>
            <span>·</span>
            <Link href="/info/terms" className="hover:text-ink">Terms</Link>
            <span>·</span>
            <Link href="/info/privacy" className="hover:text-ink">Privacy</Link>
            <span>·</span>
            <Link href="/info/return-policy" className="hover:text-ink">Returns policy</Link>
            <span>·</span>
            <Link href="/info/faq" className="hover:text-ink">FAQ</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
