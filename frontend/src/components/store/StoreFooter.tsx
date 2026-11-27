import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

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
  return (
    <footer className="bg-white border-t border-line mt-20">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-12 grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div className="space-y-4 max-w-xs">
          <Logo size="lg" />
          <p className="text-[15px] text-ink-2 leading-relaxed">
            Electronics from independent stores across India. Your payment is held securely in escrow and released to the
            seller only after your package is delivered.
          </p>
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
          <span>© 2026 Hashnate Marketplace Pvt. Ltd.</span>
          <span>Prices include GST</span>
          <span className="sm:ml-auto">Terms · Privacy · Returns policy</span>
        </div>
      </div>
    </footer>
  );
}
