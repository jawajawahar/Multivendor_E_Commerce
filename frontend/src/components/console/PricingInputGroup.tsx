"use client";

import { useEffect, useState } from "react";
import { ArrowRightLeft, Percent, Tag } from "lucide-react";
import { lkr } from "@/lib/format";

interface PricingInputGroupProps {
  price: string;
  compareAtPrice: string;
  onPriceChange: (price: string) => void;
  onCompareAtPriceChange: (compareAt: string) => void;
  required?: boolean;
}

export function PricingInputGroup({
  price,
  compareAtPrice,
  onPriceChange,
  onCompareAtPriceChange,
  required = true,
}: PricingInputGroupProps) {
  const [discountPercent, setDiscountPercent] = useState<string>("");

  const numPrice = Number(price) || 0;
  const numMrp = Number(compareAtPrice) || 0;

  // Sync discount percent whenever price or MRP change externally
  useEffect(() => {
    if (numMrp > 0 && numPrice > 0 && numMrp > numPrice) {
      const calc = Math.round(((numMrp - numPrice) / numMrp) * 100);
      setDiscountPercent(String(calc));
    } else if (numMrp > 0 && numPrice > 0 && numMrp <= numPrice) {
      setDiscountPercent("");
    }
  }, [numPrice, numMrp]);

  const handleMrpChange = (val: string) => {
    onCompareAtPriceChange(val);
    const enteredMrp = Number(val);
    const disc = Number(discountPercent);

    if (enteredMrp > 0 && disc > 0 && disc < 100) {
      const calculatedPrice = Math.round(enteredMrp * (1 - disc / 100));
      onPriceChange(String(calculatedPrice));
    } else if (enteredMrp > 0 && numPrice > 0 && enteredMrp > numPrice) {
      const calculatedDisc = Math.round(((enteredMrp - numPrice) / enteredMrp) * 100);
      setDiscountPercent(String(calculatedDisc));
    }
  };

  const handleDiscountChange = (val: string) => {
    setDiscountPercent(val);
    const disc = Number(val);

    if (val === "" || isNaN(disc) || disc <= 0) {
      return;
    }

    if (disc > 0 && disc < 100) {
      if (numMrp > 0) {
        // Compute Selling Price = MRP - Discount
        const calculatedPrice = Math.max(1, Math.round(numMrp * (1 - disc / 100)));
        onPriceChange(String(calculatedPrice));
      } else if (numPrice > 0) {
        // Compute MRP = Selling Price / (1 - Discount)
        const calculatedMrp = Math.round(numPrice / (1 - disc / 100));
        onCompareAtPriceChange(String(calculatedMrp));
      }
    }
  };

  const handlePriceChange = (val: string) => {
    onPriceChange(val);
    const enteredPrice = Number(val);
    const disc = Number(discountPercent);

    if (enteredPrice > 0 && numMrp > 0) {
      if (numMrp > enteredPrice) {
        const calculatedDisc = Math.round(((numMrp - enteredPrice) / numMrp) * 100);
        setDiscountPercent(String(calculatedDisc));
      } else {
        setDiscountPercent("");
      }
    } else if (enteredPrice > 0 && disc > 0 && disc < 100 && numMrp === 0) {
      const calculatedMrp = Math.round(enteredPrice / (1 - disc / 100));
      onCompareAtPriceChange(String(calculatedMrp));
    }
  };

  const swapToFix = () => {
    if (numMrp > 0 && numPrice > 0) {
      const higher = Math.max(numMrp, numPrice);
      const lower = Math.min(numMrp, numPrice);
      onCompareAtPriceChange(String(higher));
      onPriceChange(String(lower));
      const calc = Math.round(((higher - lower) / higher) * 100);
      setDiscountPercent(String(calc));
    }
  };

  const isMrpLower = numMrp > 0 && numPrice > 0 && numMrp <= numPrice;
  const hasValidOffer = numMrp > 0 && numPrice > 0 && numMrp > numPrice;
  const savings = hasValidOffer ? numMrp - numPrice : 0;
  const activeOff = hasValidOffer ? Math.round((savings / numMrp) * 100) : 0;

  return (
    <div className="sm:col-span-2 space-y-3 bg-tile/40 border border-line rounded-xl p-4">
      <div className="flex items-center justify-between">
        <label className="text-[13px] font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-brand" />
          Pricing & Offer Calculator
        </label>
        {activeOff > 0 && (
          <span className="text-[11px] font-extrabold uppercase bg-emerald-600 text-white px-2 py-0.5 rounded shadow-xs tracking-wide">
            {activeOff}% OFF APPLIED
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* MRP (Original Price) */}
        <div>
          <label htmlFor="input_mrp" className="label text-[12px] font-semibold text-ink-2">
            MRP (Rs.) <span className="text-ink-3 font-normal">(Original List Price)</span>
          </label>
          <div className="relative mt-1">
            <input
              id="input_mrp"
              type="number"
              min={1}
              value={compareAtPrice}
              onChange={(e) => handleMrpChange(e.target.value)}
              placeholder="e.g. 15000"
              className="input num font-semibold text-ink pr-8"
            />
          </div>
          <p className="text-[11px] text-ink-3 mt-1">Shown crossed out (M.R.P.)</p>
        </div>

        {/* Offer / Discount (%) */}
        <div>
          <label htmlFor="input_discount" className="label text-[12px] font-semibold text-ink-2">
            Offer / Discount (%) <span className="text-ink-3 font-normal">(Auto-calc)</span>
          </label>
          <div className="relative mt-1">
            <input
              id="input_discount"
              type="number"
              min={1}
              max={99}
              value={discountPercent}
              onChange={(e) => handleDiscountChange(e.target.value)}
              placeholder="e.g. 20"
              className="input num font-bold text-emerald-700 pr-8"
            />
            <Percent className="w-4 h-4 text-emerald-600 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
          <p className="text-[11px] text-ink-3 mt-1">Displayed on the product card badge</p>
        </div>

        {/* Selling Price (Customer Pays) */}
        <div>
          <label htmlFor="input_price" className="label text-[12px] font-semibold text-ink-2">
            Selling Price (Rs.) <span className="text-brand font-bold">*</span> <span className="text-ink-3 font-normal">(Final)</span>
          </label>
          <div className="relative mt-1">
            <input
              id="input_price"
              required={required}
              type="number"
              min={1}
              value={price}
              onChange={(e) => handlePriceChange(e.target.value)}
              placeholder="e.g. 12000"
              className="input num font-bold text-ink pr-8 text-lg"
            />
          </div>
          <p className="text-[11px] text-ink-3 mt-1">Final amount charged to buyer</p>
        </div>
      </div>

      {/* Warning when MRP is less than or equal to Selling Price */}
      {isMrpLower && (
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 text-[13px] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2">
            <span className="text-base leading-none">⚠️</span>
            <div>
              <p className="font-bold">MRP ({lkr(numMrp)}) is less than Selling Price ({lkr(numPrice)})!</p>
              <p className="text-amber-800 text-[12px] mt-0.5">
                In e-commerce, MRP must be the higher original price to display a discount offer.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={swapToFix}
            className="btn btn-xs bg-amber-200 hover:bg-amber-300 text-amber-950 font-bold border border-amber-400 shrink-0 flex items-center gap-1.5 self-start sm:self-auto"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" /> Swap to Fix ({lkr(numPrice)} MRP · {lkr(numMrp)} Price)
          </button>
        </div>
      )}

      {/* Savings / Offer Summary Banner */}
      {hasValidOffer && (
        <div className="rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200/90 p-3.5 text-ink shadow-xs space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <span className="flex items-center justify-center w-5 h-5 rounded-full bg-emerald-600 text-white text-[12px] font-bold">
                ✓
              </span>
              <span className="font-bold text-[13px] text-emerald-950">Customer Offer Active</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase bg-emerald-700 text-white px-2.5 py-0.5 rounded-full shadow-xs tracking-wider">
              {activeOff}% OFF
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white/90 rounded-lg p-2 border border-emerald-200/60 shadow-2xs">
              <span className="text-[11px] text-ink-3 block font-medium">Original MRP</span>
              <span className="font-bold text-ink-3 line-through text-[14px]">{lkr(numMrp)}</span>
            </div>
            <div className="bg-white/90 rounded-lg p-2 border border-emerald-200/60 shadow-2xs">
              <span className="text-[11px] text-emerald-800 block font-medium">Customer Saves</span>
              <span className="font-extrabold text-emerald-700 text-[14px]">
                {lkr(savings)}
              </span>
            </div>
            <div className="bg-emerald-600 text-white rounded-lg p-2 shadow-xs">
              <span className="text-[11px] text-emerald-100 block font-medium">Final Selling Price</span>
              <span className="font-extrabold text-[15px]">{lkr(numPrice)}</span>
            </div>
          </div>

          <p className="text-[11px] text-emerald-800 text-center font-medium pt-0.5">
            Card Badge: <strong className="font-extrabold text-emerald-950">{activeOff}% OFF</strong> will be shown on the product card.
          </p>
        </div>
      )}
    </div>
  );
}

