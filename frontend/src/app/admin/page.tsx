"use client";

import Link from "next/link";
import { useAdmin } from "@/lib/console-state";
import { isOpenDispute, stageOf } from "@/lib/labels";
import { lkr } from "@/lib/format";
import { LoadState } from "@/components/console/ConsoleShell";
import { FlowSteps } from "@/components/ui/FlowSteps";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Landmark,
  PackageCheck,
  RefreshCw,
  Sparkles,
  Store,
  TrendingUp,
  UserCheck,
} from "lucide-react";

export default function AdminOverviewPage() {
  const { stores, pendingProducts, subOrders, settlements, disputes, storeName, loading, error, reload } = useAdmin();

  const newStores = stores.filter((v) => v.status === "PENDING_APPROVAL");
  const toShip = subOrders.filter((o) => stageOf(o.status) === "TO_SHIP");
  const openDisputes = disputes.filter((d) => isOpenDispute(d.status));
  const payoutsToAction = settlements.filter(
    (s) => s.status === "STATEMENT_GENERATED" || s.status === "FINANCE_APPROVED"
  );

  const sales = subOrders.filter((o) => stageOf(o.status) !== "CANCELLED");
  const gmv = sales.reduce((s, o) => s + o.total, 0);
  const commission = sales.reduce((s, o) => s + o.commission, 0);
  const paid = settlements.filter((s) => s.status === "SETTLED").reduce((s, x) => s + x.netPayout, 0);
  const activeStores = stores.filter((v) => v.status === "ACTIVE").length;

  return (
    <>
      {/* Top Header Banner with Light Blue Accents */}
      <div className="mb-8 pb-6 border-b border-slate-200/90 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-50 border border-sky-200/70 text-sky-700 text-xs font-semibold mb-2 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse" />
            Platform Control Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Marketplace Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1 max-w-2xl leading-relaxed">
            Monitor live marketplace operations from end to end. Highlighted items require your administrative review.
          </p>
        </div>

        <button
          onClick={() => reload()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-sky-700 bg-sky-50 hover:bg-sky-100/80 border border-sky-200 transition-colors shadow-xs self-start md:self-center"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Stats
        </button>
      </div>

      <LoadState loading={loading} error={error} onRetry={reload}>
        {/* Pipeline Step Cards */}
        <FlowSteps
          title="Operational Workflow"
          steps={[
            {
              title: "Approve new sellers",
              actor: "You",
              count: newStores.length,
              countLabel: "waiting",
              href: "/admin/vendors",
              attention: newStores.length > 0,
            },
            {
              title: "Approve their products",
              actor: "You",
              count: pendingProducts.length,
              countLabel: "waiting",
              href: "/admin/products",
              attention: pendingProducts.length > 0,
            },
            {
              title: "Sellers ship orders",
              actor: "Sellers",
              count: toShip.length,
              countLabel: "to ship",
            },
            {
              title: "Settle disputes",
              actor: "You",
              count: openDisputes.length,
              countLabel: "open",
              href: "/admin/disputes",
              attention: openDisputes.length > 0,
            },
            {
              title: "Pay sellers",
              actor: "You",
              count: payoutsToAction.length,
              countLabel: "to action",
              href: "/admin/settlements",
              attention: payoutsToAction.length > 0,
            },
          ]}
        />

        {/* Structured 4-Card Stats with Light Blue, Emerald & Indigo Themes */}
        <div className="grid gap-4 sm:gap-5 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 mb-8">
          {/* 1. Sales */}
          <div className="bg-white p-5 sm:p-5.5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-sky-300 hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Gross Sales</span>
              <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200/80 text-sky-600 flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-[28px] font-black text-slate-900 tracking-tight font-sans">
                {lkr(gmv)}
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium">{sales.length} customer order packages</p>
            </div>
          </div>

          {/* 2. Commission */}
          <div className="bg-white p-5 sm:p-5.5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-teal-300 hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Commission Earned</span>
              <div className="w-9 h-9 rounded-xl bg-teal-50 border border-teal-200/80 text-teal-600 flex items-center justify-center shrink-0">
                <Coins className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-[28px] font-black text-slate-900 tracking-tight font-sans">
                {lkr(commission)}
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium">Platform revenue retained</p>
            </div>
          </div>

          {/* 3. Paid to sellers */}
          <div className="bg-white p-5 sm:p-5.5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Paid to Sellers</span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200/80 text-blue-600 flex items-center justify-center shrink-0">
                <Landmark className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-[28px] font-black text-slate-900 tracking-tight font-sans">
                {lkr(paid)}
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium">Bank settlement transfers completed</p>
            </div>
          </div>

          {/* 4. Active stores */}
          <div className="bg-white p-5 sm:p-5.5 rounded-2xl border border-slate-200/80 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Active Stores</span>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
                <Store className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-[28px] font-black text-slate-900 tracking-tight font-sans">
                {activeStores}
              </div>
              <p className="text-xs text-slate-500 mt-1 font-medium">{stores.length} total registered stores</p>
            </div>
          </div>
        </div>

        {/* Action Queues: Products & Sellers Waiting for Approval */}
        <div className="grid gap-6 lg:grid-cols-2 items-start">
          {/* Products Panel */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-sky-50/70 via-slate-50/50 to-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-100/80 text-sky-700 flex items-center justify-center">
                  <PackageCheck className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-slate-900 text-sm">Products waiting for approval</h2>
              </div>
              <Link
                href="/admin/products"
                className="text-xs font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1 transition-colors"
              >
                Review all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {pendingProducts.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2 border border-emerald-100">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-700">All caught up!</p>
                <p className="text-xs text-slate-400 mt-0.5">No products pending admin catalog approval.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pendingProducts.slice(0, 5).map((p) => (
                  <li key={p.id} className="px-5 py-3.5 flex items-center gap-3 hover:bg-sky-50/20 transition-colors">
                    <div className="w-11 h-11 rounded-lg bg-slate-100 border border-slate-200/80 overflow-hidden shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {p.imageUrls[0] && <img src={p.imageUrls[0]} alt="" className="w-full h-full object-cover" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-slate-900 truncate">{p.name}</p>
                      <p className="text-xs text-slate-500">{storeName(p.vendorId)}</p>
                    </div>
                    <span className="font-bold text-sm text-slate-900">{lkr(p.price)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Sellers Panel */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-sky-50/70 via-slate-50/50 to-white border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-100/80 text-sky-700 flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <h2 className="font-bold text-slate-900 text-sm">Sellers waiting for approval</h2>
              </div>
              <Link
                href="/admin/vendors"
                className="text-xs font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1 transition-colors"
              >
                Review all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {newStores.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-2 border border-emerald-100">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <p className="text-sm font-semibold text-slate-700">All applications processed</p>
                <p className="text-xs text-slate-400 mt-0.5">No new vendor onboarding applications waiting.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {newStores.map((v) => (
                  <li key={v.id} className="px-5 py-3.5 hover:bg-sky-50/20 transition-colors">
                    <p className="font-semibold text-sm text-slate-900">{v.storeName}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{v.email}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </LoadState>
    </>
  );
}
