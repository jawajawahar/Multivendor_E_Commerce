"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Award, Check, Copy, Gift, Plus, RefreshCw, Trash2 } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { lkr } from "@/lib/format";
import { stageOf } from "@/lib/labels";
import {
  CouponAudienceRule,
  PromoCoupon,
  PromotionsStore,
  SellerPromotion,
  UserEngagement,
} from "@/lib/promotions";
import { ActionError, PageHeader } from "@/components/console/ConsoleShell";
import { Dialog } from "@/components/ui/Dialog";

interface CustomerInfo {
  id: number;
  fullName: string;
  email: string;
}

const RULE_LABELS: Record<CouponAudienceRule, string> = {
  ALL_BUYERS: "All Buyers",
  HIGH_SPENDERS: "High-Value Spenders",
  FREQUENT_BUYERS: "Frequent Buyers",
  ENGAGED_SHOPPERS: "Engaged Shoppers (Time Spent)",
  TARGETED_USER: "Exclusive Customer Reward",
};

export default function AdminPromotionsPage() {
  const { stores, subOrders, disputes } = useAdmin();
  const [tab, setTab] = useState<"COUPONS" | "BUYERS" | "SELLERS">("COUPONS");
  const [storeData, setStoreData] = useState<PromotionsStore>({ coupons: [], sellerPromotions: [] });
  const [customers, setCustomers] = useState<CustomerInfo[]>([]);
  const [metrics, setMetrics] = useState<Record<number, { orderCount: number; lifetimeSpend: number }>>({});
  const [engagement, setEngagement] = useState<Record<string, UserEngagement>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Create Coupon Dialog
  const [creatingCoupon, setCreatingCoupon] = useState(false);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FLAT">("PERCENT");
  const [discountValue, setDiscountValue] = useState("10");
  const [minSpend, setMinSpend] = useState("1000");
  const [maxUses, setMaxUses] = useState("100");
  const [expiresAt, setExpiresAt] = useState("2027-12-31");
  const [audienceRule, setAudienceRule] = useState<CouponAudienceRule>("ALL_BUYERS");
  const [minLifetimeSpend, setMinLifetimeSpend] = useState("50000");
  const [minOrders, setMinOrders] = useState("2");
  const [minMinutesSpent, setMinMinutesSpent] = useState("10");
  const [targetUser, setTargetUser] = useState<CustomerInfo | null>(null);
  const [saving, setSaving] = useState(false);

  // Promote Seller Dialog
  const [promotingSeller, setPromotingSeller] = useState<{
    vendorId: number;
    storeName: string;
    gmv: number;
    orders: number;
  } | null>(null);
  const [sellerPromoType, setSellerPromoType] = useState<"FEATURED_BADGE" | "COMMISSION_DISCOUNT">("FEATURED_BADGE");
  const [sellerPromoTitle, setSellerPromoTitle] = useState("");
  const [sellerPromoNote, setSellerPromoNote] = useState("");
  const [sellerBadgeText, setSellerBadgeText] = useState("TOP PERFORMER");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [promoRes, custRes, metricsRes, engRes] = await Promise.all([
        fetch("/api/promotions", { cache: "no-store" }).then((r) => r.json()),
        api.customers().catch(() => []),
        api.customerOrderMetrics().catch(() => ({})),
        fetch("/api/engagement", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      ]);
      if (promoRes?.data) setStoreData(promoRes.data);
      const custList = Array.isArray(custRes) ? custRes : custRes?.data || [];
      setCustomers(Array.isArray(custList) ? custList : []);
      setMetrics(metricsRes && typeof metricsRes === "object" ? metricsRes : {});
      setEngagement(engRes?.data && typeof engRes.data === "object" ? engRes.data : {});
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const buyerLeaderboard = useMemo(() => {
    return customers
      .map((c) => {
        const m = metrics[c.id] ?? { orderCount: 0, lifetimeSpend: 0 };
        const eng = engagement[String(c.id)];
        const minutesSpent = eng ? Math.round(eng.activeSeconds / 60) : 0;
        let segment = "Standard";
        if (m.lifetimeSpend >= 100000) segment = "High Spender";
        else if (m.orderCount >= 2) segment = "Frequent Buyer";
        else if (minutesSpent >= 5) segment = "Engaged Shopper";

        return {
          ...c,
          orderCount: m.orderCount,
          lifetimeSpend: m.lifetimeSpend,
          minutesSpent,
          segment,
        };
      })
      .sort((a, b) => b.lifetimeSpend - a.lifetimeSpend || b.orderCount - a.orderCount || b.minutesSpent - a.minutesSpent);
  }, [customers, metrics, engagement]);

  const sellerLeaderboard = useMemo(() => {
    return stores
      .filter((s) => s.status === "ACTIVE")
      .map((s) => {
        const sOrders = subOrders.filter((o) => o.vendorId === s.id && stageOf(o.status) !== "CANCELLED");
        const delivered = sOrders.filter((o) => stageOf(o.status) === "DELIVERED").length;
        const gmv = sOrders.reduce((sum, o) => sum + o.total, 0);
        const sDisputes = disputes.filter((d) => d.vendorId === s.id).length;
        const activePromos = storeData.sellerPromotions.filter((p) => p.vendorId === s.id && p.active);
        return {
          vendorId: s.id,
          storeName: s.storeName,
          isOfficial: Boolean(s.platformOwned),
          orders: sOrders.length,
          delivered,
          gmv,
          disputes: sDisputes,
          activePromos,
        };
      })
      .sort((a, b) => b.gmv - a.gmv || b.orders - a.orders);
  }, [stores, subOrders, disputes, storeData.sellerPromotions]);

  const openTargetedReward = (buyer: CustomerInfo) => {
    setTargetUser(buyer);
    setAudienceRule("TARGETED_USER");
    setCode(`VIP-${buyer.fullName.split(" ")[0].toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5)}-${Math.floor(10 + Math.random() * 89)}`);
    setDiscountType("PERCENT");
    setDiscountValue("10");
    setMinSpend("500");
    setMaxUses("1");
    setCreatingCoupon(true);
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !discountValue) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          discountType,
          discountValue: Number(discountValue),
          minSpend: Number(minSpend) || 0,
          maxUses: Number(maxUses) || 100,
          expiresAt,
          audienceRule,
          minLifetimeSpend: audienceRule === "HIGH_SPENDERS" ? Number(minLifetimeSpend) || 0 : undefined,
          minOrders: audienceRule === "FREQUENT_BUYERS" ? Number(minOrders) || 1 : undefined,
          minMinutesSpent: audienceRule === "ENGAGED_SHOPPERS" ? Number(minMinutesSpent) || 5 : undefined,
          targetUserId: audienceRule === "TARGETED_USER" && targetUser ? targetUser.id : null,
          targetUserLabel: audienceRule === "TARGETED_USER" && targetUser ? `${targetUser.fullName} (${targetUser.email})` : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to create coupon");

      // Automatically notify targeted user via their Bell!
      if (audienceRule === "TARGETED_USER" && targetUser) {
        await fetch("/api/notifications", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            target: "SINGLE_BUYER",
            targetId: targetUser.id,
            targetLabel: `Buyer: ${targetUser.fullName}`,
            senderRole: "ADMIN",
            senderName: "Marketplace Rewards",
            title: `Exclusive Promo Code: ${code.trim().toUpperCase()}`,
            message: `Thank you for shopping with us! Use code ${code.trim().toUpperCase()} at checkout for ${
              discountType === "PERCENT" ? `${discountValue}% OFF` : `${lkr(Number(discountValue))} OFF`
            }.`,
            severity: "INFO",
          }),
        }).catch(() => {});
      }

      setCreatingCoupon(false);
      setTargetUser(null);
      setCode("");
      setNotice(`Promo code ${json.data.code} created and live at checkout.`);
      await loadAll();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSellerPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!promotingSeller || !sellerPromoTitle.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/promotions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "CREATE_SELLER_PROMO",
          vendorId: promotingSeller.vendorId,
          storeName: promotingSeller.storeName,
          promoType: sellerPromoType,
          title: sellerPromoTitle.trim(),
          note: sellerPromoNote.trim(),
          badgeText: sellerBadgeText.trim() || "TOP PERFORMER",
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || "Failed to grant promotion");

      // Notify that seller via their Seller Central Bell!
      await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "SINGLE_SELLER",
          targetId: promotingSeller.vendorId,
          targetLabel: `Seller: ${promotingSeller.storeName}`,
          senderRole: "ADMIN",
          senderName: "Marketplace Admin",
          title: `Store Promotion Awarded: ${sellerPromoTitle.trim()}`,
          message:
            sellerPromoNote.trim() ||
            `Congratulations! Your store "${promotingSeller.storeName}" has been promoted for strong order performance.`,
          severity: "INFO",
        }),
      }).catch(() => {});

      setPromotingSeller(null);
      setSellerPromoTitle("");
      setSellerPromoNote("");
      setNotice(`Promotion granted to ${promotingSeller.storeName} and seller notified.`);
      await loadAll();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const toggleItem = async (id: string, kind: "COUPON" | "SELLER_PROMO") => {
    await fetch("/api/promotions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, kind }),
    });
    await loadAll();
  };

  const deleteItem = async (id: string, kind: "COUPON" | "SELLER_PROMO") => {
    await fetch(`/api/promotions?id=${encodeURIComponent(id)}&kind=${kind}`, { method: "DELETE" });
    await loadAll();
  };

  return (
    <>
      <PageHeader
        title="Promotions & Loyalty Rewards"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="btn btn-secondary font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTargetUser(null);
                setAudienceRule("ALL_BUYERS");
                setCode("");
                setCreatingCoupon(true);
              }}
              className="btn btn-primary font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create Promo Code</span>
            </button>
          </div>
        }
      />

      {/* Clean underline tabs */}
      <div className="flex flex-wrap gap-1 border-b border-[#DCE6F5] mb-6">
        <button
          type="button"
          onClick={() => setTab("COUPONS")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "COUPONS"
              ? "border-[#1B6CF2] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#0D2459]"
          }`}
        >
          Promo Codes ({storeData.coupons.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("BUYERS")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "BUYERS"
              ? "border-[#1B6CF2] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#0D2459]"
          }`}
        >
          Buyer Loyalty &amp; Engagement ({buyerLeaderboard.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("SELLERS")}
          className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
            tab === "SELLERS"
              ? "border-[#1B6CF2] text-[#0D2459]"
              : "border-transparent text-[#64748B] hover:text-[#0D2459]"
          }`}
        >
          Seller Performance Promotions ({sellerLeaderboard.length})
        </button>
      </div>

      {notice && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {notice}
        </div>
      )}
      <div className="mb-4">
        <ActionError message={error} />
      </div>

      {tab === "COUPONS" && (
        storeData.coupons.length === 0 ? (
          <div className="rounded-xl border border-[#DCE6F5] bg-white p-12 text-center">
            <p className="text-sm font-semibold text-[#0D2459]">No promo codes created yet</p>
            <p className="text-xs text-[#64748B] mt-1">
              Create targeted promo codes for high spenders, frequent buyers, or active shoppers. They work live at checkout.
            </p>
            <button
              type="button"
              onClick={() => setCreatingCoupon(true)}
              className="btn btn-primary text-xs mt-4"
            >
              Create First Promo Code
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {storeData.coupons.map((c: PromoCoupon) => (
              <div key={c.id} className="rounded-xl border border-[#DCE6F5] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-extrabold text-sm bg-[#EEF3FA] px-3 py-1 rounded-md border border-[#DCE6F5] text-[#0D2459]">
                    {c.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleItem(c.id, "COUPON")}
                    className={`text-xs font-bold ${c.active ? "text-emerald-700" : "text-[#94A3B8]"}`}
                  >
                    {c.active ? "Active" : "Paused"}
                  </button>
                </div>

                <div>
                  <p className="font-extrabold text-[#0D2459] text-lg">
                    {c.discountType === "PERCENT" ? `${c.discountValue}% OFF` : `${lkr(c.discountValue)} OFF`}
                  </p>
                  <p className="text-xs font-semibold text-[#1B6CF2] mt-0.5">
                    {c.targetUserLabel || RULE_LABELS[c.audienceRule]}
                  </p>
                </div>

                <div className="text-xs text-[#64748B] space-y-0.5 pt-2 border-t border-[#EEF3FA]">
                  <p>Min. order: {lkr(c.minSpend)} · Expires: {c.expiresAt}</p>
                  <p className="num">Redemptions: {c.usedCount} / {c.maxUses}</p>
                </div>

                <div className="pt-2 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(c.code);
                      setCopiedId(c.id);
                      setTimeout(() => setCopiedId(null), 1500);
                    }}
                    className="text-xs font-semibold text-[#1B6CF2] inline-flex items-center gap-1 hover:underline"
                  >
                    {copiedId === c.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === c.id ? "Copied" : "Copy Code"}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem(c.id, "COUPON")}
                    className="text-xs font-semibold text-red-600 inline-flex items-center gap-1 hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === "BUYERS" && (
        <div className="rounded-xl border border-[#DCE6F5] bg-white overflow-x-auto">
          <table className="data-table w-full">
            <thead>
              <tr>
                <th className="w-[24%]">Buyer</th>
                <th className="w-[16%] text-right">Time Spent</th>
                <th className="w-[14%] text-right">Orders</th>
                <th className="w-[18%] text-right">Lifetime Spend</th>
                <th className="w-[14%]">Segment</th>
                <th className="w-[14%] text-right pr-6">Reward</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3FA]">
              {buyerLeaderboard.map((b) => (
                <tr key={b.id}>
                  <td className="py-3.5">
                    <p className="font-semibold text-[#0D2459] text-sm">{b.fullName}</p>
                    <p className="text-xs text-[#64748B]">{b.email}</p>
                  </td>
                  <td className="py-3.5 text-right text-sm num text-[#334155]">
                    {b.minutesSpent} mins
                  </td>
                  <td className="py-3.5 text-right text-sm num font-semibold text-[#0D2459]">
                    {b.orderCount}
                  </td>
                  <td className="py-3.5 text-right text-sm num font-bold text-[#0D2459]">
                    {lkr(b.lifetimeSpend)}
                  </td>
                  <td className="py-3.5 text-xs font-semibold text-[#1B6CF2]">
                    {b.segment}
                  </td>
                  <td className="py-3.5 text-right pr-6 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openTargetedReward(b)}
                      className="btn btn-sm btn-secondary text-xs inline-flex items-center gap-1"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Grant Promo</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "SELLERS" && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[#DCE6F5] bg-white overflow-x-auto">
            <table className="data-table w-full">
              <thead>
                <tr>
                  <th className="w-[24%]">Seller Store</th>
                  <th className="w-[12%] text-right">Orders</th>
                  <th className="w-[12%] text-right">Delivered</th>
                  <th className="w-[18%] text-right">Total GMV</th>
                  <th className="w-[10%] text-right">Disputes</th>
                  <th className="w-[24%] text-right pr-6">Performance Promotion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FA]">
                {sellerLeaderboard.map((s) => (
                  <tr key={s.vendorId}>
                    <td className="py-3.5">
                      <p className="font-semibold text-[#0D2459] text-sm">{s.storeName}</p>
                      {s.activePromos.length > 0 && (
                        <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                          Active: {s.activePromos.map((p) => p.title).join(", ")}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 text-right text-sm num text-[#334155]">{s.orders}</td>
                    <td className="py-3.5 text-right text-sm num text-emerald-700 font-semibold">{s.delivered}</td>
                    <td className="py-3.5 text-right text-sm num font-bold text-[#0D2459]">{lkr(s.gmv)}</td>
                    <td className="py-3.5 text-right text-sm num text-[#64748B]">{s.disputes}</td>
                    <td className="py-3.5 text-right pr-6 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => {
                          setPromotingSeller(s);
                          setSellerPromoTitle("Top Performing Seller Spotlight");
                          setSellerPromoNote(`Awarded for ${s.orders} orders (${lkr(s.gmv)} GMV).`);
                        }}
                        className="btn btn-sm btn-primary text-xs inline-flex items-center gap-1"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Promote Seller</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {storeData.sellerPromotions.length > 0 && (
            <div className="rounded-xl border border-[#DCE6F5] bg-white p-5 space-y-3">
              <h3 className="text-sm font-bold text-[#0D2459]">Granted Seller Promotions</h3>
              <div className="divide-y divide-[#EEF3FA]">
                {storeData.sellerPromotions.map((sp: SellerPromotion) => (
                  <div key={sp.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-bold text-[#0D2459]">
                        {sp.storeName} · <span className="text-[#1B6CF2]">{sp.title}</span>
                      </p>
                      <p className="text-xs text-[#64748B]">{sp.note}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleItem(sp.id, "SELLER_PROMO")}
                        className="btn btn-sm btn-secondary text-xs"
                      >
                        {sp.active ? "Active (Pause)" : "Paused (Activate)"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteItem(sp.id, "SELLER_PROMO")}
                        className="btn btn-sm btn-danger text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Coupon Dialog */}
      <Dialog
        open={creatingCoupon}
        onClose={() => setCreatingCoupon(false)}
        width="md"
        title={targetUser ? `Reward ${targetUser.fullName}` : "Create Promo Code"}
        description="Validated live on the checkout page with automatic eligibility checks."
        footer={
          <>
            <button type="button" onClick={() => setCreatingCoupon(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" form="coupon-form" disabled={saving} className="btn btn-primary">
              {saving ? "Creating…" : "Create Promo Code"}
            </button>
          </>
        }
      >
        <form id="coupon-form" onSubmit={handleCreateCoupon} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Promo Code</label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. LOYAL10 or VIP500"
                className="input font-mono uppercase font-bold"
              />
            </div>
            <div>
              <label className="label">Eligibility Rule</label>
              <select
                value={audienceRule}
                onChange={(e) => setAudienceRule(e.target.value as CouponAudienceRule)}
                className="input"
              >
                <option value="ALL_BUYERS">All Buyers</option>
                <option value="HIGH_SPENDERS">High-Value Spenders (Min Lifetime Spend)</option>
                <option value="FREQUENT_BUYERS">Frequent Buyers (Min Orders)</option>
                <option value="ENGAGED_SHOPPERS">Engaged Shoppers (Time Spent)</option>
                {targetUser && <option value="TARGETED_USER">Exclusive: {targetUser.fullName}</option>}
              </select>
            </div>
          </div>

          {audienceRule === "HIGH_SPENDERS" && (
            <div>
              <label className="label">Minimum Lifetime Spend Required (Rs. LKR)</label>
              <input
                type="number"
                min={0}
                value={minLifetimeSpend}
                onChange={(e) => setMinLifetimeSpend(e.target.value)}
                className="input num"
              />
            </div>
          )}

          {audienceRule === "FREQUENT_BUYERS" && (
            <div>
              <label className="label">Minimum Previous Orders Required</label>
              <input
                type="number"
                min={1}
                value={minOrders}
                onChange={(e) => setMinOrders(e.target.value)}
                className="input num"
              />
            </div>
          )}

          {audienceRule === "ENGAGED_SHOPPERS" && (
            <div>
              <label className="label">Minimum Active Store Time (Minutes)</label>
              <input
                type="number"
                min={1}
                value={minMinutesSpent}
                onChange={(e) => setMinMinutesSpent(e.target.value)}
                className="input num"
              />
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Discount Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FLAT")}
                className="input"
              >
                <option value="PERCENT">Percentage (%)</option>
                <option value="FLAT">Flat Amount (Rs. LKR)</option>
              </select>
            </div>
            <div>
              <label className="label">Discount Value</label>
              <input
                type="number"
                required
                min={1}
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="input num font-bold"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="label">Min Order (Rs.)</label>
              <input
                type="number"
                min={0}
                value={minSpend}
                onChange={(e) => setMinSpend(e.target.value)}
                className="input num"
              />
            </div>
            <div>
              <label className="label">Max Uses</label>
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                className="input num"
              />
            </div>
            <div>
              <label className="label">Expiry Date</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="input"
              />
            </div>
          </div>
        </form>
      </Dialog>

      {/* Promote Seller Dialog */}
      {promotingSeller && (
        <Dialog
          open={!!promotingSeller}
          onClose={() => setPromotingSeller(null)}
          width="md"
          title={`Promote ${promotingSeller.storeName}`}
          description={`Performance: ${promotingSeller.orders} orders · ${lkr(promotingSeller.gmv)} GMV`}
          footer={
            <>
              <button type="button" onClick={() => setPromotingSeller(null)} className="btn btn-secondary">
                Cancel
              </button>
              <button type="submit" form="seller-promo-form" disabled={saving} className="btn btn-primary">
                {saving ? "Saving…" : "Grant & Notify Seller"}
              </button>
            </>
          }
        >
          <form id="seller-promo-form" onSubmit={handleCreateSellerPromo} className="space-y-4">
            <div>
              <label className="label">Promotion Type</label>
              <select
                value={sellerPromoType}
                onChange={(e) => setSellerPromoType(e.target.value as any)}
                className="input"
              >
                <option value="FEATURED_BADGE">Featured Top Performer Spotlight</option>
                <option value="COMMISSION_DISCOUNT">Commission Rebate Reward</option>
              </select>
            </div>
            <div>
              <label className="label">Promotion Title</label>
              <input
                required
                value={sellerPromoTitle}
                onChange={(e) => setSellerPromoTitle(e.target.value)}
                className="input"
              />
            </div>
            <div>
              <label className="label">Badge / Note</label>
              <textarea
                rows={3}
                value={sellerPromoNote}
                onChange={(e) => setSellerPromoNote(e.target.value)}
                className="input !h-auto min-h-[85px] py-2 !rounded-xl"
              />
            </div>
          </form>
        </Dialog>
      )}
    </>
  );
}
