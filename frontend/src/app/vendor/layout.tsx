"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Banknote,
  BarChart3,
  Boxes,
  Check,
  Clock,
  Headphones,
  LayoutDashboard,
  Package,
  Percent,
  Settings,
  Store,
  Tag,
  Truck,
  Users,
} from "lucide-react";
import { ConsoleShell } from "@/components/console/ConsoleShell";
import { SellerProvider, useSeller } from "@/lib/console-state";
import { isOpenDispute, stageOf } from "@/lib/labels";
import { Logo } from "@/components/ui/Logo";
import { clearSession } from "@/lib/session";

function VendorStatusGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { store, orders, listings, disputes, loading, reload } = useSeller();
  const [reasonsMap, setReasonsMap] = useState<Record<number, string>>({});

  useEffect(() => {
    try {
      const stored = localStorage.getItem("admin_vendor_reasons");
      if (stored) {
        setReasonsMap(JSON.parse(stored));
      }
    } catch {}
  }, []);

  const handleSignOut = () => {
    clearSession();
    router.push("/login");
  };

  if (loading && !store) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-500">Loading merchant account...</div>
      </div>
    );
  }

  if (!store) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900 mb-1">No Store Account Found</h2>
          <p className="text-sm text-slate-500 mb-6">
            We couldn&apos;t find an active seller store associated with your profile.
          </p>
          <div className="flex gap-3 justify-center">
            <Link href="/sell" className="btn btn-primary text-sm">
              Apply to Sell
            </Link>
            <button onClick={handleSignOut} className="btn btn-secondary text-sm">
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 1. HARD GATE: PENDING_APPROVAL
  // Strong typography, spacious layout, clean linear milestones (No AI badges or cramped cards)
  if (store.status === "PENDING_APPROVAL") {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
        {/* Minimal Executive Top Bar */}
        <header className="h-16 px-6 sm:px-12 border-b border-slate-200 bg-white flex items-center justify-between sticky top-0 z-30">
          <Logo href="/" product="Seller Central" size="md" />
          <div className="flex items-center gap-6">
            <Link href="/" className="text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors">
              Storefront ↗
            </Link>
            <button
              onClick={handleSignOut}
              className="text-sm font-medium text-slate-500 hover:text-slate-900 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Center Container with Generous Spacing & Bold Typography */}
        <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
          <div className="max-w-2xl w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-12 text-left">
            {/* Header Section with Strong Typography */}
            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Application Under Review
              </h1>
              <p className="text-base sm:text-lg text-slate-600 mt-3 leading-relaxed">
                Your merchant application for <span className="font-semibold text-slate-900">{store.storeName}</span> has been received. Our team verifies every seller account before opening catalog access.
              </p>
            </div>

            {/* Stepper / Milestones with Strong Typography & Wide Breathing Room */}
            <div className="mt-10 pt-8 border-t border-slate-200">
              <div className="space-y-8 relative pl-1">
                {/* Step 1: Finished */}
                <div className="relative flex items-start gap-5">
                  <div className="relative z-10 flex items-center justify-center w-8 h-8 rounded-full bg-emerald-600 text-white shrink-0 mt-0.5">
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  {/* Vertical connecting line */}
                  <div className="absolute left-[15px] top-8 w-[2px] h-[calc(100%+16px)] bg-emerald-600" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        1. Application & Business Info
                      </h2>
                      <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                        Finished
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Store contact information and registration profile submitted successfully.
                    </p>
                  </div>
                </div>

                {/* Step 2: Currently In Review */}
                <div className="relative flex items-start gap-5">
                  <div className="relative z-10 flex items-center justify-center w-8 h-8 rounded-full bg-amber-500 text-white shrink-0 mt-0.5">
                    <Clock className="w-4 h-4 stroke-[2.5]" />
                  </div>
                  {/* Vertical connecting line */}
                  <div className="absolute left-[15px] top-8 w-[2px] h-[calc(100%+16px)] bg-slate-200" />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-slate-900">
                        2. Administrator Review & Verification
                      </h2>
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                        In Review
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                      Administrator is verifying merchant authenticity and compliance to ensure a safe shopping experience.
                    </p>
                  </div>
                </div>

                {/* Step 3: Waiting */}
                <div className="relative flex items-start gap-5">
                  <div className="relative z-10 flex items-center justify-center w-8 h-8 rounded-full bg-white border-2 border-slate-300 text-slate-400 shrink-0 mt-0.5">
                    <Store className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-base sm:text-lg font-bold text-slate-400">
                        3. Seller Central & Catalog Launch
                      </h2>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                        Waiting
                      </span>
                    </div>
                    <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                      Direct access to publish products, manage inventory, and process orders activates immediately upon approval.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="mt-10 pt-8 border-t border-slate-200 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => reload()}
                className="btn btn-primary h-12 px-6 text-sm font-semibold flex-1 rounded-xl"
              >
                Refresh Approval Status
              </button>
              <Link
                href="/"
                className="btn btn-secondary h-12 px-6 text-sm font-semibold flex-1 text-center rounded-xl"
              >
                Browse Marketplace
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. HARD GATE: REJECTED (Declined)
  if (store.status === "REJECTED") {
    const reason =
      reasonsMap[store.id] ||
      store.statusReason ||
      "KYC business verification document mismatch or illegible registration certificate.";

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
        <header className="h-16 px-6 sm:px-10 border-b border-slate-200 bg-white flex items-center justify-between">
          <Logo href="/" product="Seller Central" size="md" />
          <button
            onClick={handleSignOut}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
          >
            Sign Out
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-panel p-7 sm:p-9 text-left">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Application Not Approved
            </h1>

            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              Your store application for <span className="font-semibold text-slate-900">{store.storeName}</span> was not approved by administration.
            </p>

            <div className="mt-6 p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                Reason Provided:
              </span>
              <p className="text-slate-600 leading-relaxed font-normal">{reason}</p>
            </div>

            <div className="mt-7 flex gap-2.5">
              <Link href="/" className="btn btn-secondary text-xs font-semibold flex-1 text-center">
                Back to Shop
              </Link>
              <button onClick={handleSignOut} className="btn btn-secondary text-xs font-semibold flex-1">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 3. HARD GATE: SUSPENDED
  if (store.status === "SUSPENDED") {
    const reason =
      reasonsMap[store.id] ||
      store.statusReason ||
      "Merchant SLA compliance and terms review.";

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
        <header className="h-16 px-6 sm:px-10 border-b border-slate-200 bg-white flex items-center justify-between">
          <Logo href="/" product="Seller Central" size="md" />
          <button
            onClick={handleSignOut}
            className="text-xs font-semibold text-slate-500 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors"
          >
            Sign Out
          </button>
        </header>

        <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-panel p-7 sm:p-9 text-left">
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Store Account Suspended
            </h1>

            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              The merchant account for <span className="font-semibold text-slate-900">{store.storeName}</span> has been temporarily suspended. Product listings are hidden from public view.
            </p>

            <div className="mt-6 p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs">
              <span className="font-semibold text-slate-700 block mb-1">
                Suspension Reason:
              </span>
              <p className="text-slate-600 leading-relaxed font-normal">{reason}</p>
            </div>

            <div className="mt-7 flex gap-2.5">
              <Link href="/" className="btn btn-secondary text-xs font-semibold flex-1 text-center">
                Back to Shop
              </Link>
              <button onClick={handleSignOut} className="btn btn-secondary text-xs font-semibold flex-1">
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 4. ACTIVE / VERIFIED: Full access to Seller Central
  const openDisputes = disputes.filter((d) => isOpenDispute(d.status)).length;
  const toShipCount = orders.filter((o) => stageOf(o.status) === "TO_SHIP").length;
  const pendingProductsCount = listings.filter((l) => l.status === "PENDING_APPROVAL").length;

  return (
    <ConsoleShell
      role="VENDOR"
      product="Seller Central"
      nav={[
        { href: "/vendor/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/vendor/products", label: "Products", icon: Tag, count: pendingProductsCount },
        { href: "/vendor/orders", label: "Orders", icon: Package, count: toShipCount },
        { href: "/vendor/inventory", label: "Inventory", icon: Boxes },
        { href: "/vendor/shipping", label: "Shipping", icon: Truck },
        { href: "/vendor/promotions", label: "Promotions", icon: Percent },
        { href: "/vendor/payouts", label: "Finance & Payouts", icon: Banknote },
        { href: "/vendor/customers", label: "Customers", icon: Users },
        { href: "/vendor/analytics", label: "Analytics", icon: BarChart3 },
        { href: "/vendor/store", label: "Store Profile", icon: Store },
        { href: "/vendor/support", label: "Support & Disputes", icon: Headphones, count: openDisputes },
        { href: "/vendor/settings", label: "Settings & KYC", icon: Settings },
      ]}
    >
      {children}
    </ConsoleShell>
  );
}

export default function VendorLayout({ children }: { children: React.ReactNode }) {
  return (
    <SellerProvider>
      <VendorStatusGate>{children}</VendorStatusGate>
    </SellerProvider>
  );
}
