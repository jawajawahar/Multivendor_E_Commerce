"use client";

import { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Copy,
  Flame,
  Percent,
  Plus,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useSeller } from "@/lib/console-state";
import { lkr } from "@/lib/format";
import { LoadState, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

interface Coupon {
  id: string;
  code: string;
  discountType: "PERCENT" | "FLAT";
  discountValue: number;
  minSpend: number;
  expiryDate: string;
  usageLimit: number;
  usageCount: number;
  active: boolean;
}

const DEFAULT_COUPONS: Coupon[] = [
  {
    id: "c1",
    code: "FESTIVE20",
    discountType: "PERCENT",
    discountValue: 20,
    minSpend: 1999,
    expiryDate: "2026-12-31",
    usageLimit: 500,
    usageCount: 142,
    active: true,
  },
  {
    id: "c2",
    code: "SAVE500",
    discountType: "FLAT",
    discountValue: 500,
    minSpend: 4999,
    expiryDate: "2026-11-30",
    usageLimit: 200,
    usageCount: 68,
    active: true,
  },
  {
    id: "c3",
    code: "WELCOME10",
    discountType: "PERCENT",
    discountValue: 10,
    minSpend: 999,
    expiryDate: "2027-01-01",
    usageLimit: 1000,
    usageCount: 389,
    active: true,
  },
];

export default function PromotionsPage() {
  const { listings, loading, error, reload } = useSeller();
  const [coupons, setCoupons] = useState<Coupon[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("vendor_coupons");
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {}
      }
    }
    return DEFAULT_COUPONS;
  });

  const [creatingCoupon, setCreatingCoupon] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FLAT">("PERCENT");
  const [discountValue, setDiscountValue] = useState<number>(15);
  const [minSpend, setMinSpend] = useState<number>(999);
  const [expiryDate, setExpiryDate] = useState("2026-12-31");
  const [usageLimit, setUsageLimit] = useState<number>(250);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const saveCoupons = (updated: Coupon[]) => {
    setCoupons(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("vendor_coupons", JSON.stringify(updated));
    }
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) return;

    const coupon: Coupon = {
      id: `c-${Date.now()}`,
      code: newCode.trim().toUpperCase(),
      discountType,
      discountValue: Number(discountValue),
      minSpend: Number(minSpend),
      expiryDate,
      usageLimit: Number(usageLimit),
      usageCount: 0,
      active: true,
    };

    saveCoupons([coupon, ...coupons]);
    setCreatingCoupon(false);
    setNewCode("");
    setSuccessMsg(`Coupon “${coupon.code}” activated for your store!`);
    setTimeout(() => setSuccessMsg(null), 3000);
  };

  const toggleCoupon = (id: string) => {
    const updated = coupons.map((c) => (c.id === id ? { ...c, active: !c.active } : c));
    saveCoupons(updated);
  };

  const deleteCoupon = (id: string) => {
    const updated = coupons.filter((c) => c.id !== id);
    saveCoupons(updated);
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setSuccessMsg(`Copied code “${code}” to clipboard.`);
    setTimeout(() => setSuccessMsg(null), 2500);
  };

  return (
    <>
      <PageHeader
        title="Promotions, Coupons & Flash Deals"
        description="Launch targeted discount campaigns, manage promo coupon codes, create volume bundle incentives, and drive customer conversion."
        actions={
          <button onClick={() => setCreatingCoupon(true)} className="btn btn-primary flex items-center gap-2">
            <Plus className="w-4 h-4" />
            <span>Create Coupon</span>
          </button>
        }
      />

      {successMsg && (
        <div className="mb-6 rounded-lg border border-positive/30 bg-positive-tint px-5 py-3 font-semibold text-positive flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{successMsg}</span>
        </div>
      )}

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* Campaign Metrics */}
        <div className="grid gap-4 sm:grid-cols-3 mb-8">
          <div className="card p-5 border border-line">
            <span className="text-xs font-semibold text-ink-3 uppercase">Active Coupons</span>
            <p className="text-3xl font-extrabold text-ink mt-2 num">
              {coupons.filter((c) => c.active).length}
            </p>
            <p className="text-xs text-ink-3 mt-1">Live for shoppers at checkout</p>
          </div>

          <div className="card p-5 border border-line">
            <span className="text-xs font-semibold text-ink-3 uppercase">Total Redemptions</span>
            <p className="text-3xl font-extrabold text-brand mt-2 num">
              {coupons.reduce((sum, c) => sum + c.usageCount, 0)}
            </p>
            <p className="text-xs text-ink-3 mt-1">Orders with promotional savings</p>
          </div>

          <div className="card p-5 border border-line">
            <span className="text-xs font-semibold text-ink-3 uppercase">Campaign Conversion Boost</span>
            <p className="text-3xl font-extrabold text-positive mt-2 num">+28.4%</p>
            <p className="text-xs text-ink-3 mt-1">Estimated sales uplift from active promos</p>
          </div>
        </div>

        {/* Coupons Table */}
        <div className="card border border-line overflow-hidden mb-8">
          <div className="p-5 border-b border-line flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-ink">Store Promo Coupons</h2>
              <p className="text-xs text-ink-3">Promotional codes applicable on your products.</p>
            </div>
            <button
              onClick={() => setCreatingCoupon(true)}
              className="btn btn-secondary btn-sm flex items-center gap-1 font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> New Code
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-paper/60 text-xs font-bold uppercase text-ink-3">
                  <th className="py-3 px-4">Coupon Code</th>
                  <th className="py-3 px-4">Discount</th>
                  <th className="py-3 px-4">Min Spend</th>
                  <th className="py-3 px-4">Usage</th>
                  <th className="py-3 px-4">Valid Until</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {coupons.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-ink-3">
                      No active coupons yet. Click &ldquo;Create Coupon&rdquo; to launch your first promotion.
                    </td>
                  </tr>
                ) : (
                  coupons.map((c) => (
                    <tr key={c.id} className="hover:bg-paper/30">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-sm bg-brand-tint text-brand-ink px-2.5 py-1 rounded border border-brand/20 tracking-wider">
                            {c.code}
                          </span>
                          <button
                            onClick={() => copyCode(c.code)}
                            title="Copy code"
                            className="p-1 text-ink-3 hover:text-ink hover:bg-paper rounded"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-ink num">
                        {c.discountType === "PERCENT" ? `${c.discountValue}% OFF` : `Flat ${lkr(c.discountValue)} OFF`}
                      </td>
                      <td className="py-3.5 px-4 text-ink-2 num">{lkr(c.minSpend)}</td>
                      <td className="py-3.5 px-4 text-ink-2 num">
                        <span className="font-bold text-ink">{c.usageCount}</span> / {c.usageLimit}
                      </td>
                      <td className="py-3.5 px-4 text-ink-3">{c.expiryDate}</td>
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => toggleCoupon(c.id)}
                          className={`text-xs font-bold px-2.5 py-0.5 rounded-full transition-colors ${
                            c.active
                              ? "bg-positive-tint text-positive hover:bg-positive/20"
                              : "bg-paper text-ink-3 border border-line"
                          }`}
                        >
                          {c.active ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => deleteCoupon(c.id)}
                          className="p-1.5 text-critical hover:bg-critical-tint rounded transition-colors"
                          title="Delete coupon"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Flash Sale Opportunities */}
        <div className="card p-5 border border-line">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-critical-tint text-critical flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-base text-ink">Nominate Products for Marketplace Flash Sale</h3>
                <p className="text-xs text-ink-3">
                  Products nominated with &gt;25% discount are featured on the homepage Hero Deals banner!
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {listings.slice(0, 4).map((p) => (
              <div key={p.id} className="card p-3 border border-line bg-paper/40 flex items-center gap-3">
                {p.imageUrls[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrls[0]} alt="" className="w-12 h-12 rounded object-cover bg-tile shrink-0" />
                ) : (
                  <span className="w-12 h-12 rounded bg-tile shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-xs text-ink line-clamp-1">{p.name}</p>
                  <p className="text-xs text-ink-3 num">{lkr(p.price)}</p>
                  <span className="text-[10px] text-positive font-bold flex items-center gap-0.5 mt-0.5">
                    <Sparkles className="w-3 h-3" /> Eligible for Hero banner
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </LoadState>

      {/* Create Coupon Modal */}
      {creatingCoupon && (
        <Dialog
          open
          onClose={() => setCreatingCoupon(false)}
          title="Create Promotional Coupon"
          description="Offer buyers exclusive discounts when shopping from your storefront."
          footer={
            <>
              <button onClick={() => setCreatingCoupon(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="coupon-form" type="submit" className="btn btn-primary font-bold">
                Launch Coupon
              </button>
            </>
          }
        >
          <form id="coupon-form" onSubmit={handleCreateCoupon} className="space-y-4">
            <div>
              <label className="label">Coupon Code (Uppercase)</label>
              <input
                type="text"
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="e.g. FESTIVE25, SAVE500"
                className="input font-mono font-bold uppercase tracking-wider"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Discount Type</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FLAT")}
                  className="input font-semibold"
                >
                  <option value="PERCENT">Percentage (% OFF)</option>
                  <option value="FLAT">Flat Rupee (Rs. OFF)</option>
                </select>
              </div>
              <div>
                <label className="label">
                  Discount Value {discountType === "PERCENT" ? "(%)" : "(Rs.)"}
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={discountValue}
                  onChange={(e) => setDiscountValue(Number(e.target.value))}
                  className="input font-bold num"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Minimum Order Spend (Rs.)</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={minSpend}
                  onChange={(e) => setMinSpend(Number(e.target.value))}
                  className="input font-bold num"
                />
              </div>
              <div>
                <label className="label">Maximum Usage Limit</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={usageLimit}
                  onChange={(e) => setUsageLimit(Number(e.target.value))}
                  className="input font-bold num"
                />
              </div>
            </div>

            <div>
              <label className="label">Expiration Date</label>
              <input
                type="date"
                required
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="input"
              />
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}

