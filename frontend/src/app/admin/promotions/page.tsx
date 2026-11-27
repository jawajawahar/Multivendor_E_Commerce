"use client";

import { useState } from "react";
import { 
  Check, 
  Copy, 
  Flame, 
  Megaphone, 
  Plus, 
  Sparkles, 
  Tag, 
  Trash2 
} from "lucide-react";
import { lkr, formatDate } from "@/lib/format";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";
import { StatusMark } from "@/components/ui/StatusMark";

interface Coupon {
  id: string;
  code: string;
  type: "PERCENTAGE" | "FLAT";
  value: number;
  minSpend: number;
  maxDiscount?: number;
  usageLimit: number;
  usedCount: number;
  expiresAt: string;
  status: "ACTIVE" | "EXPIRED" | "DISABLED";
}

interface Campaign {
  id: string;
  title: string;
  badge: string;
  startDate: string;
  endDate: string;
  participatingStores: number;
  featuredProductsCount: number;
  status: "LIVE" | "UPCOMING" | "CONCLUDED";
}

export default function AdminPromotionsPage() {
  const [tab, setTab] = useState<"COUPONS" | "CAMPAIGNS">("COUPONS");
  const [creatingCoupon, setCreatingCoupon] = useState(false);

  const [coupons, setCoupons] = useState<Coupon[]>([
    { id: "CP1", code: "WELCOME10", type: "PERCENTAGE", value: 10, minSpend: 999, maxDiscount: 500, usageLimit: 5000, usedCount: 1420, expiresAt: "2026-12-31", status: "ACTIVE" },
    { id: "CP2", code: "HASHNATE500", type: "FLAT", value: 500, minSpend: 4999, usageLimit: 1000, usedCount: 380, expiresAt: "2026-11-30", status: "ACTIVE" },
    { id: "CP3", code: "FREESHIP", type: "FLAT", value: 99, minSpend: 499, usageLimit: 10000, usedCount: 4210, expiresAt: "2026-12-15", status: "ACTIVE" },
    { id: "CP4", code: "FESTIVE20", type: "PERCENTAGE", value: 20, minSpend: 2999, maxDiscount: 1500, usageLimit: 2000, usedCount: 2000, expiresAt: "2026-10-31", status: "EXPIRED" },
  ]);

  const [campaigns, setCampaigns] = useState<Campaign[]>([
    { id: "CMP1", title: "Mega Tech Festival 2026", badge: "TOP SELLER OFFER", startDate: "2026-11-01", endDate: "2026-11-10", participatingStores: 14, featuredProductsCount: 48, status: "LIVE" },
    { id: "CMP2", title: "Black Friday & Cyber Week Deals", badge: "FLASH SALE", startDate: "2026-11-24", endDate: "2026-11-30", participatingStores: 25, featuredProductsCount: 120, status: "UPCOMING" },
    { id: "CMP3", title: "Diwali Super Bonanza", badge: "FESTIVE DEAL", startDate: "2026-10-20", endDate: "2026-10-30", participatingStores: 32, featuredProductsCount: 190, status: "CONCLUDED" },
  ]);

  // New Coupon Form State
  const [newCode, setNewCode] = useState("");
  const [newType, setNewType] = useState<"PERCENTAGE" | "FLAT">("PERCENTAGE");
  const [newValue, setNewValue] = useState(15);
  const [newMinSpend, setNewMinSpend] = useState(1499);
  const [newExpires, setNewExpires] = useState("2026-12-31");

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) return;

    const coupon: Coupon = {
      id: `CP${Date.now()}`,
      code: newCode.trim().toUpperCase(),
      type: newType,
      value: Number(newValue),
      minSpend: Number(newMinSpend),
      usageLimit: 2500,
      usedCount: 0,
      expiresAt: newExpires,
      status: "ACTIVE",
    };

    setCoupons((prev) => [coupon, ...prev]);
    setCreatingCoupon(false);
    setNewCode("");
  };

  const deleteCoupon = (id: string) => {
    setCoupons((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <>
      <PageHeader
        title="Promotions & Marketing"
        description="Marketplace discounts: platform coupons, site-wide campaign festivals, and flash sale product participation."
        actions={
          <button onClick={() => setCreatingCoupon(true)} className="btn btn-primary font-bold flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create Global Coupon
          </button>
        }
      />

      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "COUPONS", label: "Marketplace Coupons", count: coupons.filter((c) => c.status === "ACTIVE").length },
          { id: "CAMPAIGNS", label: "Site-Wide Campaigns", count: campaigns.length },
        ]}
      />

      {tab === "COUPONS" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {coupons.map((c) => (
            <div key={c.id} className="card p-5 space-y-3 relative overflow-hidden border border-line hover:border-line-strong transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <span className="font-mono text-lg font-black tracking-wider text-brand px-2 py-1 bg-brand-tint rounded border border-brand/20">
                    {c.code}
                  </span>
                  <p className="text-xs text-ink-3 mt-2">Expires {c.expiresAt}</p>
                </div>
                <StatusMark tone={c.status === "ACTIVE" ? "positive" : "neutral"}>
                  {c.status}
                </StatusMark>
              </div>

              <div className="border-t border-line pt-3 space-y-1 text-xs text-ink-2">
                <p className="font-bold text-sm text-ink">
                  {c.type === "PERCENTAGE" ? `${c.value}% OFF` : `${lkr(c.value)} FLAT OFF`}
                </p>
                <p>Min. Spend required: <strong className="text-ink">{lkr(c.minSpend)}</strong></p>
                <p>Redemptions: <strong className="text-ink">{c.usedCount}</strong> / {c.usageLimit}</p>
              </div>

              <div className="border-t border-line pt-2.5 flex items-center justify-between text-xs">
                <button
                  onClick={() => navigator.clipboard.writeText(c.code)}
                  className="text-brand font-semibold hover:underline flex items-center gap-1"
                >
                  <Copy className="w-3.5 h-3.5" /> Copy Code
                </button>
                <button
                  onClick={() => deleteCoupon(c.id)}
                  className="text-negative hover:underline flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "CAMPAIGNS" && (
        <div className="space-y-4">
          {campaigns.map((cmp) => (
            <div key={cmp.id} className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase bg-amber-500 text-white px-2 py-0.5 rounded shadow-xs tracking-wider">
                    {cmp.badge}
                  </span>
                  <h4 className="font-bold text-ink text-base">{cmp.title}</h4>
                </div>
                <p className="text-xs text-ink-3">
                  Duration: {cmp.startDate} to {cmp.endDate} · {cmp.participatingStores} Stores Participating · {cmp.featuredProductsCount} Featured Deals
                </p>
              </div>

              <div className="flex items-center gap-3">
                <StatusMark tone={cmp.status === "LIVE" ? "positive" : cmp.status === "UPCOMING" ? "warning" : "neutral"}>
                  {cmp.status}
                </StatusMark>
                <button className="btn btn-secondary text-xs font-semibold">
                  Manage Deals ↗
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Coupon Modal */}
      {creatingCoupon && (
        <Dialog
          open
          onClose={() => setCreatingCoupon(false)}
          title="Create Marketplace Discount Coupon"
          description="Global promotional voucher redeemable at checkout by any customer."
          width="md"
          footer={
            <div className="flex justify-end gap-2 w-full">
              <button type="button" onClick={() => setCreatingCoupon(false)} className="btn btn-secondary">
                Cancel
              </button>
              <button form="coupon-form" type="submit" className="btn btn-primary font-bold">
                Publish Coupon
              </button>
            </div>
          }
        >
          <form id="coupon-form" onSubmit={handleCreateCoupon} className="space-y-4 text-left">
            <div>
              <label className="label">Coupon Code (Promo Code)</label>
              <input
                required
                placeholder="e.g. MEGAFEST20"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                className="input font-mono font-bold uppercase tracking-wider"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Discount Type</label>
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as any)}
                  className="input font-medium"
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FLAT">Flat Cash (Rs.)</option>
                </select>
              </div>

              <div>
                <label className="label">Discount Value</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={newValue}
                  onChange={(e) => setNewValue(Number(e.target.value))}
                  className="input num font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Min. Order Spend (Rs.)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={newMinSpend}
                  onChange={(e) => setNewMinSpend(Number(e.target.value))}
                  className="input num font-bold"
                />
              </div>

              <div>
                <label className="label">Expiration Date</label>
                <input
                  type="date"
                  required
                  value={newExpires}
                  onChange={(e) => setNewExpires(e.target.value)}
                  className="input"
                />
              </div>
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
