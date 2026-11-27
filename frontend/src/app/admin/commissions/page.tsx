"use client";

import { useState } from "react";
import { 
  Check, 
  HelpCircle, 
  Layers, 
  Percent, 
  Save, 
  Sliders, 
  Store, 
  Tag 
} from "lucide-react";
import { lkr } from "@/lib/format";
import { PageHeader } from "@/components/console/ConsoleShell";

interface CategoryRate {
  id: number;
  category: string;
  rate: number;
  type: "PERCENTAGE" | "FIXED";
  effectiveDate: string;
}

interface SellerOverride {
  vendorId: number;
  storeName: string;
  tier: "PLATINUM" | "GOLD" | "STANDARD";
  customRate: number;
  reason: string;
}

export default function AdminCommissionsPage() {
  const [globalRate, setGlobalRate] = useState(5.0);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Category specific commission matrix
  const [categoryRates, setCategoryRates] = useState<CategoryRate[]>([
    { id: 1, category: "Smartphones & Tablets", rate: 5.0, type: "PERCENTAGE", effectiveDate: "2026-01-01" },
    { id: 4, category: "Cameras & Optics", rate: 6.0, type: "PERCENTAGE", effectiveDate: "2026-01-01" },
    { id: 5, category: "Electronic Accessories", rate: 8.0, type: "PERCENTAGE", effectiveDate: "2026-01-01" },
    { id: 7, category: "Audio & Headphones", rate: 7.0, type: "PERCENTAGE", effectiveDate: "2026-01-01" },
    { id: 8, category: "Gaming & Consoles", rate: 5.5, type: "PERCENTAGE", effectiveDate: "2026-01-01" },
    { id: 9, category: "Watches & Wearables", rate: 9.0, type: "PERCENTAGE", effectiveDate: "2026-01-01" },
  ]);

  // Seller tier overrides
  const [sellerOverrides, setSellerOverrides] = useState<SellerOverride[]>([
    { vendorId: 1, storeName: "ProLens Studio", tier: "PLATINUM", customRate: 4.0, reason: "High volume top seller agreement (> Rs. 2.5M/mo)" },
    { vendorId: 2, storeName: "AudioCraft Official", tier: "GOLD", customRate: 4.5, reason: "Exclusive brand partner" },
    { vendorId: 3, storeName: "VoltCore Direct", tier: "STANDARD", customRate: 5.0, reason: "Standard default marketplace tier" },
  ]);

  // Live Commission Calculator Test
  const [calcAmount, setCalcAmount] = useState(10000);
  const [calcRate, setCalcRate] = useState(5.0);

  const calculatedFee = Math.round((calcAmount * calcRate) / 100);
  const calculatedSellerNet = calcAmount - calculatedFee;

  const handleSave = () => {
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2500);
  };

  const updateCategoryRate = (id: number, newRate: number) => {
    setCategoryRates((prev) =>
      prev.map((c) => (c.id === id ? { ...c, rate: newRate } : c))
    );
  };

  return (
    <>
      <PageHeader
        title="Commission Management"
        description="Configure marketplace revenue cut: baseline platform rate, category-specific margins, and high-volume seller tier agreements."
        actions={
          <button onClick={handleSave} className="btn btn-primary flex items-center gap-2 font-bold">
            {savedSuccess ? (
              <>
                <Check className="w-4 h-4 text-emerald-300" /> Changes Saved!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" /> Save Commission Rules
              </>
            )}
          </button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        {/* Global Commission Setting */}
        <div className="card p-5 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <div>
              <h3 className="text-base font-bold text-ink">Global Marketplace Baseline Commission</h3>
              <p className="text-xs text-ink-3 mt-0.5">Applied to all product categories unless a category or store override is specified.</p>
            </div>
            <span className="text-[11px] font-extrabold uppercase bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">
              CURRENT DEFAULT
            </span>
          </div>

          <div className="flex items-center gap-4 pt-2">
            <div className="relative max-w-xs flex-1">
              <input
                type="number"
                step="0.1"
                min="0"
                max="50"
                value={globalRate}
                onChange={(e) => setGlobalRate(Number(e.target.value))}
                className="input num text-2xl font-black text-ink pr-10"
              />
              <Percent className="w-5 h-5 text-ink-3 absolute right-3 top-1/2 -translate-y-1/2" />
            </div>
            <div className="text-xs text-ink-2 space-y-1">
              <p>• Deducted automatically during seller weekly settlement calculation.</p>
              <p>• GST on platform commission is automatically included in tax reports.</p>
            </div>
          </div>
        </div>

        {/* Live Simulator Widget */}
        <div className="card p-5 bg-gradient-to-br from-paper to-tile/60 space-y-3">
          <h3 className="text-sm font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-brand" /> Commission Calculator
          </h3>
          <div>
            <label className="text-xs font-semibold text-ink-3">Order Subtotal (Rs.)</label>
            <input
              type="number"
              value={calcAmount}
              onChange={(e) => setCalcAmount(Number(e.target.value))}
              className="input num font-bold text-sm mt-1"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-ink-3">Applied Commission Rate (%)</label>
            <input
              type="number"
              step="0.5"
              value={calcRate}
              onChange={(e) => setCalcRate(Number(e.target.value))}
              className="input num font-bold text-sm mt-1"
            />
          </div>
          <div className="pt-2 border-t border-line space-y-1 text-xs">
            <div className="flex justify-between font-medium">
              <span className="text-ink-3">Platform Yield:</span>
              <span className="num font-bold text-emerald-700">{lkr(calculatedFee)}</span>
            </div>
            <div className="flex justify-between font-medium">
              <span className="text-ink-3">Seller Disbursed:</span>
              <span className="num font-bold text-ink">{lkr(calculatedSellerNet)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category-wise Commission Matrix */}
      <div className="card p-5 mb-8 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div>
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand" /> Category-Wise Commission Rules
            </h3>
            <p className="text-xs text-ink-3 mt-0.5">Overrides global baseline based on industry product vertical margins.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3">
                <th className="py-2.5 px-3">Category Name</th>
                <th className="py-2.5 px-3">Rule Type</th>
                <th className="py-2.5 px-3">Commission Rate</th>
                <th className="py-2.5 px-3">Effective Date</th>
                <th className="py-2.5 px-3 text-right">Preview On Rs. 10,000 Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {categoryRates.map((c) => (
                <tr key={c.id} className="hover:bg-paper/40">
                  <td className="py-3 px-3 font-semibold text-ink flex items-center gap-2">
                    <Tag className="w-3.5 h-3.5 text-brand" />
                    {c.category}
                  </td>
                  <td className="py-3 px-3 text-xs font-mono font-bold text-ink-2">
                    PERCENTAGE (%)
                  </td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1.5 max-w-[120px]">
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        max="30"
                        value={c.rate}
                        onChange={(e) => updateCategoryRate(c.id, Number(e.target.value))}
                        className="input num font-bold text-sm py-1 px-2"
                      />
                      <span className="text-xs font-bold text-ink-3">%</span>
                    </div>
                  </td>
                  <td className="py-3 px-3 text-xs text-ink-3">
                    {c.effectiveDate}
                  </td>
                  <td className="py-3 px-3 text-right num font-bold text-emerald-700">
                    {lkr((10000 * c.rate) / 100)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Seller Specific Tier Agreements */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <div>
            <h3 className="text-base font-bold text-ink flex items-center gap-2">
              <Store className="w-4 h-4 text-brand" /> Seller-Specific Agreements & Tiers
            </h3>
            <p className="text-xs text-ink-3 mt-0.5">Special negotiated rates for volume merchants and verified flagship stores.</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3">
                <th className="py-2.5 px-3">Seller Store</th>
                <th className="py-2.5 px-3">Merchant Tier</th>
                <th className="py-2.5 px-3">Negotiated Rate</th>
                <th className="py-2.5 px-3">Agreement Justification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sellerOverrides.map((s) => (
                <tr key={s.vendorId} className="hover:bg-paper/40">
                  <td className="py-3 px-3 font-semibold text-ink">
                    {s.storeName}
                  </td>
                  <td className="py-3 px-3">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded tracking-wider uppercase ${
                      s.tier === "PLATINUM" ? "bg-purple-100 text-purple-900" : s.tier === "GOLD" ? "bg-amber-100 text-amber-900" : "bg-tile text-ink"
                    }`}>
                      {s.tier}
                    </span>
                  </td>
                  <td className="py-3 px-3 num font-black text-brand text-base">
                    {s.customRate}%
                  </td>
                  <td className="py-3 px-3 text-xs text-ink-2">
                    {s.reason}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
