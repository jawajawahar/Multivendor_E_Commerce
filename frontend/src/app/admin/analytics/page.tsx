"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import { api, errorMessage } from "@/lib/api";
import { useAdmin } from "@/lib/console-state";
import { lkr } from "@/lib/format";
import { stageOf } from "@/lib/labels";
import { Category, Order, Product } from "@/lib/types";
import { ActionError, LoadState, PageHeader } from "@/components/console/ConsoleShell";

type TimeRange = "7D" | "30D" | "90D" | "ALL";

interface PaymentRecord {
  id: number;
  orderId?: number;
  amount: number;
  method?: string;
  status?: string;
  createdAt?: string;
}

function daysAgoDate(days: number): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - days);
  return d;
}

function inRange(iso: string | undefined, range: TimeRange): boolean {
  if (range === "ALL" || !iso) return true;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return true;
  const days = range === "7D" ? 7 : range === "30D" ? 30 : 90;
  return dt >= daysAgoDate(days - 1);
}

export default function AdminAnalyticsPage() {
  const { stores, pendingProducts, subOrders, settlements, disputes, platformStore, loading, error, reload } =
    useAdmin();

  const [timeRange, setTimeRange] = useState<TimeRange>("30D");
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [approvedProducts, setApprovedProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customerCount, setCustomerCount] = useState<number>(0);
  const [extraLoading, setExtraLoading] = useState(true);
  const [extraError, setExtraError] = useState<string | null>(null);

  const loadExtra = useCallback(async () => {
    setExtraLoading(true);
    setExtraError(null);
    try {
      const [ordRes, payRes, prodRes, catRes, custRes] = await Promise.all([
        api.allOrders().catch(() => []),
        api.allPayments().catch(() => []),
        api.productsByStatus("APPROVED").catch(() => []),
        api.allCategories().catch(() => []),
        api.customers().catch(() => []),
      ]);
      setOrders(Array.isArray(ordRes) ? ordRes : []);
      setPayments(Array.isArray(payRes) ? payRes : []);
      setApprovedProducts(Array.isArray(prodRes) ? prodRes : []);
      setCategories(Array.isArray(catRes) ? catRes : []);
      const custList = Array.isArray(custRes) ? custRes : custRes?.data || [];
      setCustomerCount(Array.isArray(custList) ? custList.length : 0);
    } catch (e) {
      setExtraError(errorMessage(e));
    } finally {
      setExtraLoading(false);
    }
  }, []);

  useEffect(() => {
    loadExtra();
  }, [loadExtra]);

  const handleRefresh = async () => {
    await Promise.all([reload(), loadExtra()]);
  };

  const orderCreatedAtById = useMemo(
    () => new Map(orders.map((o) => [o.id, o.createdAt])),
    [orders]
  );

  // Filter sub-orders and payments by selected range
  const rangedSubOrders = useMemo(
    () => subOrders.filter((o) => inRange(orderCreatedAtById.get(o.orderId), timeRange)),
    [subOrders, orderCreatedAtById, timeRange]
  );

  const activeSales = useMemo(
    () => rangedSubOrders.filter((o) => stageOf(o.status) !== "CANCELLED"),
    [rangedSubOrders]
  );

  const totalGmv = useMemo(() => activeSales.reduce((s, o) => s + o.total, 0), [activeSales]);
  const totalCommission = useMemo(() => activeSales.reduce((s, o) => s + o.commission, 0), [activeSales]);
  const officialGmv = useMemo(
    () => activeSales.filter((o) => platformStore && o.vendorId === platformStore.id).reduce((s, o) => s + o.total, 0),
    [activeSales, platformStore]
  );
  const aov = activeSales.length > 0 ? totalGmv / activeSales.length : 0;
  const takeRate = totalGmv > 0 ? (totalCommission / totalGmv) * 100 : 0;

  const disbursedPayouts = useMemo(
    () => settlements.filter((s) => s.status === "SETTLED").reduce((sum, s) => sum + s.netPayout, 0),
    [settlements]
  );
  const pendingPayouts = useMemo(
    () => settlements.filter((s) => s.status !== "SETTLED").reduce((sum, s) => sum + s.netPayout, 0),
    [settlements]
  );

  const rangedDisputes = useMemo(
    () => disputes.filter((d) => inRange(d.createdAt, timeRange)),
    [disputes, timeRange]
  );
  const openDisputes = useMemo(
    () =>
      disputes.filter(
        (d) =>
          d.status === "OPENED" ||
          d.status === "VENDOR_RESPONDED" ||
          d.status === "UNDER_NEGOTIATION" ||
          d.status === "ESCALATED_TO_ADMIN"
      ).length,
    [disputes]
  );
  const disputeRate =
    rangedSubOrders.length > 0 ? (rangedDisputes.length / rangedSubOrders.length) * 100 : 0;

  // Daily sales trend (last 7 days or last 14 days depending on range)
  const dailyTrend = useMemo(() => {
    const bucketDays = timeRange === "7D" ? 7 : 14;
    const buckets: { key: string; label: string; amount: number; count: number }[] = [];
    for (let i = bucketDays - 1; i >= 0; i--) {
      const d = daysAgoDate(i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
      buckets.push({ key, label, amount: 0, count: 0 });
    }
    const map = new Map(buckets.map((b) => [b.key, b]));
    for (const o of activeSales) {
      const created = orderCreatedAtById.get(o.orderId);
      if (!created) continue;
      const key = new Date(created).toISOString().slice(0, 10);
      const bucket = map.get(key);
      if (bucket) {
        bucket.amount += o.total;
        bucket.count += 1;
      }
    }
    return buckets;
  }, [activeSales, orderCreatedAtById, timeRange]);

  const maxDailyAmount = Math.max(1, ...dailyTrend.map((d) => d.amount));
  const peakDay = dailyTrend.reduce(
    (best, cur) => (cur.amount > best.amount ? cur : best),
    dailyTrend[0] ?? { label: "—", amount: 0, count: 0 }
  );

  // Order lifecycle breakdown
  const orderStages = useMemo(() => {
    const defs = [
      { key: "PLACED", label: "Placed / Routed", color: "bg-[#1B6CF2]" },
      { key: "PACKED", label: "Packed & Ready", color: "bg-sky-500" },
      { key: "SHIPPED", label: "In Transit", color: "bg-indigo-500" },
      { key: "DELIVERED", label: "Delivered", color: "bg-emerald-600" },
      { key: "CANCELLED", label: "Cancelled", color: "bg-red-500" },
    ] as const;

    const total = Math.max(1, rangedSubOrders.length);
    return defs.map((d) => {
      const matching = rangedSubOrders.filter((o) => stageOf(o.status) === d.key);
      const volume = matching.reduce((s, o) => s + o.total, 0);
      return {
        ...d,
        count: matching.length,
        volume,
        pct: Math.round((matching.length / total) * 100),
      };
    });
  }, [rangedSubOrders]);

  // Payment method breakdown
  const paymentBreakdown = useMemo(() => {
    const ranged = payments.filter((p) => inRange(p.createdAt, timeRange));
    const grouped = new Map<string, { method: string; count: number; amount: number }>();
    for (const p of ranged) {
      const m = (p.method || "OTHER").toUpperCase();
      const entry = grouped.get(m) ?? { method: m, count: 0, amount: 0 };
      entry.count += 1;
      entry.amount += Number(p.amount) || 0;
      grouped.set(m, entry);
    }
    const list = Array.from(grouped.values()).sort((a, b) => b.amount - a.amount);
    const totalAmt = Math.max(1, list.reduce((s, x) => s + x.amount, 0));
    return list.map((x) => ({ ...x, share: Math.round((x.amount / totalAmt) * 100) }));
  }, [payments, timeRange]);

  // Category distribution from real orders + approved catalog products
  const categoryStats = useMemo(() => {
    const productById = new Map(approvedProducts.map((p) => [p.id, p]));
    const catById = new Map(categories.map((c) => [c.id, c.name]));
    const map = new Map<string, { name: string; gmv: number; units: number; listings: number }>();

    for (const c of categories) {
      map.set(c.name, { name: c.name, gmv: 0, units: 0, listings: 0 });
    }
    for (const p of approvedProducts) {
      const cname = p.categoryName || catById.get(p.categoryId) || "General";
      const entry = map.get(cname) ?? { name: cname, gmv: 0, units: 0, listings: 0 };
      entry.listings += 1;
      map.set(cname, entry);
    }
    for (const o of activeSales) {
      for (const it of o.items || []) {
        const prod = productById.get(it.productId);
        const cname = prod?.categoryName || (prod ? catById.get(prod.categoryId) : undefined) || "General";
        const entry = map.get(cname) ?? { name: cname, gmv: 0, units: 0, listings: 0 };
        entry.gmv += it.lineTotal || it.unitPrice * it.quantity;
        entry.units += it.quantity;
        map.set(cname, entry);
      }
    }

    const list = Array.from(map.values())
      .filter((x) => x.gmv > 0 || x.listings > 0)
      .sort((a, b) => b.gmv - a.gmv || b.listings - a.listings);

    const maxGmv = Math.max(1, list.reduce((s, x) => s + x.gmv, 0));
    return list.map((x) => ({
      ...x,
      share: x.gmv > 0 ? Math.round((x.gmv / maxGmv) * 100) : 0,
    }));
  }, [approvedProducts, categories, activeSales]);

  // Store leaderboard from real stores, subOrders, and disputes
  const storeLeaderboard = useMemo(() => {
    return stores
      .map((st) => {
        const storeOrders = activeSales.filter((o) => o.vendorId === st.id);
        const gmv = storeOrders.reduce((s, o) => s + o.total, 0);
        const comm = storeOrders.reduce((s, o) => s + o.commission, 0);
        const net = storeOrders.reduce((s, o) => s + o.vendorEarnings, 0);
        const storeDisputes = disputes.filter((d) => d.vendorId === st.id).length;
        return {
          id: st.id,
          name: st.storeName,
          isOfficial: Boolean(st.platformOwned),
          status: st.status,
          orders: storeOrders.length,
          gmv,
          comm,
          net,
          disputes: storeDisputes,
        };
      })
      .sort((a, b) => b.gmv - a.gmv || b.orders - a.orders);
  }, [stores, activeSales, disputes]);

  const exportReport = () => {
    const headers = "Store,Status,Orders,GMV (LKR),Commission (LKR),Seller Net (LKR),Disputes\n";
    const rows = storeLeaderboard
      .map((s) => `"${s.name}",${s.status},${s.orders},${s.gmv},${s.comm},${s.net},${s.disputes}`)
      .join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `marketplace_report_${timeRange}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const activeStoresCount = stores.filter((s) => s.status === "ACTIVE").length;
  const deliveredCount = rangedSubOrders.filter((o) => stageOf(o.status) === "DELIVERED").length;
  const successPaymentsCount = payments.filter((p) => p.status === "SUCCESS" || p.status === "COMPLETED").length;

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        actions={
          <div className="flex items-center gap-2">
            <select
              aria-label="Time range"
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as TimeRange)}
              className="input !h-9 !py-1 font-semibold text-xs"
            >
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="90D">Last 90 Days</option>
              <option value="ALL">All Time</option>
            </select>
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading || extraLoading}
              className="btn btn-secondary text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading || extraLoading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={exportReport}
              className="btn btn-primary text-xs font-semibold flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      />

      <div className="mb-4">
        <ActionError message={extraError} />
      </div>

      <LoadState loading={loading && extraLoading} error={error} onRetry={handleRefresh}>
        {/* Primary Financial KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div className="rounded-xl border border-[#DCE6F5] bg-white p-5">
            <p className="text-[11.5px] font-bold text-[#64748B] uppercase tracking-wider">Total GMV</p>
            <p className="num text-2xl sm:text-3xl font-extrabold text-[#0D2459] mt-2">{lkr(totalGmv)}</p>
            <p className="text-xs text-[#64748B] mt-1">
              {activeSales.length} active sub-orders · Own store: {lkr(officialGmv)}
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE6F5] bg-white p-5">
            <p className="text-[11.5px] font-bold text-[#64748B] uppercase tracking-wider">Platform Commission</p>
            <p className="num text-2xl sm:text-3xl font-extrabold text-emerald-700 mt-2">{lkr(totalCommission)}</p>
            <p className="text-xs text-[#64748B] mt-1">
              {takeRate.toFixed(1)}% effective take rate
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE6F5] bg-white p-5">
            <p className="text-[11.5px] font-bold text-[#64748B] uppercase tracking-wider">Seller Payouts</p>
            <p className="num text-2xl sm:text-3xl font-extrabold text-[#0D2459] mt-2">{lkr(disbursedPayouts)}</p>
            <p className="text-xs text-[#64748B] mt-1">
              Disbursed · Pending statements: {lkr(pendingPayouts)}
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE6F5] bg-white p-5">
            <p className="text-[11.5px] font-bold text-[#64748B] uppercase tracking-wider">Avg Order &amp; Disputes</p>
            <p className="num text-2xl sm:text-3xl font-extrabold text-[#0D2459] mt-2">{lkr(aov)}</p>
            <p className="text-xs text-[#64748B] mt-1">
              Dispute rate: {disputeRate.toFixed(1)}% ({openDisputes} open)
            </p>
          </div>
        </div>

        {/* System Operational State Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          <div className="rounded-xl border border-[#DCE6F5] bg-white px-4 py-3">
            <p className="text-[11px] font-semibold text-[#64748B] uppercase">Active Sellers</p>
            <p className="num text-lg font-bold text-[#0D2459] mt-0.5">
              {activeStoresCount} <span className="text-xs font-normal text-[#64748B]">/ {stores.length} total</span>
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE6F5] bg-white px-4 py-3">
            <p className="text-[11px] font-semibold text-[#64748B] uppercase">Live Products</p>
            <p className="num text-lg font-bold text-[#0D2459] mt-0.5">
              {approvedProducts.length}{" "}
              <span className="text-xs font-normal text-[#64748B]">({pendingProducts.length} pending)</span>
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE6F5] bg-white px-4 py-3">
            <p className="text-[11px] font-semibold text-[#64748B] uppercase">Customers</p>
            <p className="num text-lg font-bold text-[#0D2459] mt-0.5">{customerCount}</p>
          </div>
          <div className="rounded-xl border border-[#DCE6F5] bg-white px-4 py-3">
            <p className="text-[11px] font-semibold text-[#64748B] uppercase">Delivered Orders</p>
            <p className="num text-lg font-bold text-[#0D2459] mt-0.5">
              {deliveredCount}{" "}
              <span className="text-xs font-normal text-[#64748B]">/ {rangedSubOrders.length}</span>
            </p>
          </div>
          <div className="rounded-xl border border-[#DCE6F5] bg-white px-4 py-3 col-span-2 sm:col-span-1">
            <p className="text-[11px] font-semibold text-[#64748B] uppercase">Payments Captured</p>
            <p className="num text-lg font-bold text-[#0D2459] mt-0.5">
              {successPaymentsCount}{" "}
              <span className="text-xs font-normal text-[#64748B]">/ {payments.length} txns</span>
            </p>
          </div>
        </div>

        {/* Daily Sales Trend Bar Chart */}
        <div className="rounded-xl border border-[#DCE6F5] bg-white p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="font-bold text-[#0D2459] text-base">
                Daily Gross Sales Trend ({timeRange === "7D" ? "Last 7 Days" : "Last 14 Days"})
              </h3>
              <p className="text-xs text-[#64748B]">
                Live order revenue from {orders.length} buyer orders
              </p>
            </div>
            {peakDay.amount > 0 && (
              <span className="text-xs font-mono font-bold text-[#0D2459] bg-[#EEF3FA] px-2.5 py-1 rounded-md">
                Peak: {peakDay.label} ({lkr(peakDay.amount)})
              </span>
            )}
          </div>

          <div className="h-52 flex items-end gap-2 sm:gap-3 pt-6 pb-2 border-b border-[#EEF3FA]">
            {dailyTrend.map((d) => {
              const pct = d.amount > 0 ? Math.max(8, Math.round((d.amount / maxDailyAmount) * 100)) : 2;
              return (
                <div key={d.key} className="flex-1 flex flex-col items-center gap-1.5 group h-full justify-end min-w-0">
                  <span className="text-[10px] font-bold text-[#0D2459] opacity-0 group-hover:opacity-100 transition-opacity num whitespace-nowrap">
                    {d.amount > 0 ? lkr(d.amount) : "0"}
                  </span>
                  <div
                    style={{ height: `${pct}%` }}
                    title={`${d.label}: ${lkr(d.amount)} (${d.count} orders)`}
                    className={`w-full rounded-t-md transition-colors ${
                      d.amount > 0 ? "bg-[#1B6CF2] group-hover:bg-[#1558C9]" : "bg-[#EEF3FA]"
                    }`}
                  />
                  <span className="text-[10.5px] font-medium text-[#64748B] truncate max-w-full">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Order Lifecycle & Payment Methods */}
        <div className="grid gap-6 lg:grid-cols-2 mb-6">
          <div className="rounded-xl border border-[#DCE6F5] bg-white p-6">
            <h3 className="font-bold text-[#0D2459] text-base mb-4">Order Fulfilment State</h3>
            {rangedSubOrders.length === 0 ? (
              <p className="text-sm text-[#64748B] py-6 text-center">No orders in the selected period.</p>
            ) : (
              <div className="space-y-3.5">
                {orderStages.map((st) => (
                  <div key={st.key}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#0D2459]">{st.label}</span>
                      <span className="text-[#64748B] num">
                        {st.count} ({st.pct}%) · {lkr(st.volume)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EEF3FA] overflow-hidden">
                      <div style={{ width: `${st.pct}%` }} className={`h-full rounded-full ${st.color}`} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE6F5] bg-white p-6">
            <h3 className="font-bold text-[#0D2459] text-base mb-4">Payment Method Breakdown</h3>
            {paymentBreakdown.length === 0 ? (
              <p className="text-sm text-[#64748B] py-6 text-center">No payment transactions recorded yet.</p>
            ) : (
              <div className="space-y-3.5">
                {paymentBreakdown.map((pm) => (
                  <div key={pm.method}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#0D2459]">{pm.method}</span>
                      <span className="text-[#64748B] num">
                        {pm.count} txns · {lkr(pm.amount)} ({pm.share}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EEF3FA] overflow-hidden">
                      <div style={{ width: `${pm.share}%` }} className="h-full rounded-full bg-[#1B6CF2]" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Category Distribution & Store Leaderboard */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-[#DCE6F5] bg-white p-6">
            <h3 className="font-bold text-[#0D2459] text-base mb-4">Category Sales &amp; Catalog</h3>
            {categoryStats.length === 0 ? (
              <p className="text-sm text-[#64748B] py-6 text-center">No category activity yet.</p>
            ) : (
              <div className="space-y-3.5">
                {categoryStats.map((cat) => (
                  <div key={cat.name}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-[#0D2459]">
                        {cat.name}{" "}
                        <span className="font-normal text-[#64748B]">({cat.listings} live)</span>
                      </span>
                      <span className="text-[#334155] font-semibold num">
                        {lkr(cat.gmv)} ({cat.share}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EEF3FA] overflow-hidden">
                      <div style={{ width: `${cat.share}%` }} className="h-full rounded-full bg-emerald-600" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#DCE6F5] bg-white overflow-x-auto">
            <div className="px-6 pt-5 pb-3">
              <h3 className="font-bold text-[#0D2459] text-base">Store Performance</h3>
            </div>
            {storeLeaderboard.length === 0 ? (
              <p className="text-sm text-[#64748B] p-6 text-center">No stores registered yet.</p>
            ) : (
              <table className="data-table w-full">
                <thead>
                  <tr>
                    <th>Store</th>
                    <th className="text-right">Orders</th>
                    <th className="text-right">GMV</th>
                    <th className="text-right">Commission</th>
                    <th className="text-right pr-6">Disputes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF3FA]">
                  {storeLeaderboard.map((st) => (
                    <tr key={st.id}>
                      <td className="py-3 font-semibold text-[#0D2459] text-sm">
                        {st.name}
                        {st.isOfficial && (
                          <span className="ml-1.5 text-[10px] font-bold uppercase text-emerald-700">
                            (Own)
                          </span>
                        )}
                      </td>
                      <td className="py-3 text-right text-sm num text-[#334155]">{st.orders}</td>
                      <td className="py-3 text-right text-sm font-bold text-[#0D2459] num">{lkr(st.gmv)}</td>
                      <td className="py-3 text-right text-sm text-emerald-700 font-semibold num">{lkr(st.comm)}</td>
                      <td className="py-3 text-right pr-6 text-sm num text-[#64748B]">{st.disputes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </LoadState>
    </>
  );
}
