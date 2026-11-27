"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { seetuApi } from "@/lib/seetu-api";
import { SeetuGroupSummary } from "@/lib/seetu-types";
import { ArrowRight, Clock, RefreshCw, Sparkles, Users } from "lucide-react";

export default function SeetuBrowsePage() {
  const [groups, setGroups] = useState<SeetuGroupSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "ENROLLING" | "ACTIVE" | "COMPLETED">("ALL");

  const loadData = () => {
    setLoading(true);
    setError(null);
    seetuApi
      .listOpenGroups()
      .then((data) => setGroups(data || []))
      .catch((err) => {
        console.error(err);
        setError(err.message || "Failed to load Seetu schemes. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const filtered = groups.filter((g) => (filter === "ALL" ? true : g.status === filter));

  return (
    <div className="max-w-[1320px] mx-auto px-4 sm:px-6 py-8">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-brand to-brand-ink rounded-2xl p-6 sm:p-10 text-white shadow-lift relative overflow-hidden mb-8">
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles className="w-3.5 h-3.5" />
            Digital Porul Seetu
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Buy Electronics with Zero Interest Group Savings
          </h1>
          <p className="mt-3 text-white/80 text-base sm:text-lg leading-relaxed">
            Join with fellow shoppers, receive your allotted lottery turn number, pay affordable monthly installments, and
            get your authentic product delivered straight to your home when your turn arrives!
          </p>
          <div className="mt-6 flex flex-wrap gap-4">
            <Link
              href="/seetu/mine"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-white text-brand-ink font-semibold text-sm hover:bg-white/90 transition-colors shadow-xs"
            >
              My Seetus & Dues
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* How it Works Banner */}
      <div className="grid sm:grid-cols-3 gap-4 mb-10">
        <div className="bg-white p-5 rounded-xl border border-line shadow-xs">
          <div className="w-8 h-8 rounded-full bg-brand-tint text-brand font-bold flex items-center justify-center text-sm mb-3">
            1
          </div>
          <h3 className="font-bold text-ink text-base mb-1">Join & Get Turn Number</h3>
          <p className="text-sm text-ink-3 leading-relaxed">
            Select a product and join the group. A transparent lottery assigns your fixed delivery turn (e.g., Month 1, Month 2).
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-line shadow-xs">
          <div className="w-8 h-8 rounded-full bg-brand-tint text-brand font-bold flex items-center justify-center text-sm mb-3">
            2
          </div>
          <h3 className="font-bold text-ink text-base mb-1">Pay Monthly Installments</h3>
          <p className="text-sm text-ink-3 leading-relaxed">
            All members contribute their fixed monthly amount on time through UPI/Card or verified cash.
          </p>
        </div>
        <div className="bg-white p-5 rounded-xl border border-line shadow-xs">
          <div className="w-8 h-8 rounded-full bg-brand-tint text-brand font-bold flex items-center justify-center text-sm mb-3">
            3
          </div>
          <h3 className="font-bold text-ink text-base mb-1">Receive Your Product</h3>
          <p className="text-sm text-ink-3 leading-relaxed">
            In your turn month, your brand-new item is dispatched directly by verified vendors to your doorstep!
          </p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-line pb-4 mb-6">
        {(["ALL", "ENROLLING", "ACTIVE", "COMPLETED"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              filter === tab ? "bg-brand text-white" : "text-ink-3 hover:text-ink hover:bg-paper"
            }`}
          >
            {tab === "ALL" ? "All Schemes" : tab === "ENROLLING" ? "Open for Joining" : tab === "ACTIVE" ? "Active Pools" : "Completed"}
          </button>
        ))}
      </div>

      {/* Groups Grid */}
      {error ? (
        <div className="py-16 text-center bg-white rounded-xl border border-line p-8 max-w-md mx-auto shadow-xs">
          <p className="text-critical font-medium mb-2">{error}</p>
          <p className="text-xs text-ink-3 mb-5">
            Microservice cold start or temporary sync. Please retry.
          </p>
          <button
            onClick={loadData}
            className="btn btn-primary bg-brand text-white hover:bg-brand-ink text-sm inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Try Again
          </button>
        </div>
      ) : loading ? (
        <div className="py-20 text-center text-ink-3 font-medium">Loading available Seetu schemes...</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center bg-white rounded-xl border border-dashed border-line">
          <p className="text-ink-2 font-medium">No Seetu groups found in this category.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((g) => {
            const progress = Math.min(100, Math.round((g.enrolledCount / g.totalMembers) * 100));
            return (
              <div
                key={g.id}
                className="bg-white rounded-xl border border-line overflow-hidden shadow-xs hover:shadow-lift transition-all flex flex-col"
              >
                {/* Image */}
                <div className="aspect-[4/3] bg-paper relative flex items-center justify-center p-4 overflow-hidden border-b border-line">
                  {g.productImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={g.productImageUrl}
                      alt={g.productName}
                      className="max-h-full max-w-full object-contain hover:scale-105 transition-transform"
                    />
                  ) : (
                    <div className="text-ink-4 text-xs font-semibold">No Image Available</div>
                  )}
                  <span
                    className={`absolute top-3 right-3 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                      g.status === "ENROLLING"
                        ? "bg-positive/10 text-positive border border-positive/20"
                        : g.status === "ACTIVE"
                        ? "bg-brand/10 text-brand border border-brand/20"
                        : "bg-paper text-ink-3"
                    }`}
                  >
                    {g.status}
                  </span>
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-ink text-lg line-clamp-1 mb-1">{g.title}</h3>
                    <p className="text-sm text-ink-3 line-clamp-1 mb-4">{g.productName}</p>

                    <div className="grid grid-cols-2 gap-3 py-3 border-y border-line text-sm mb-4">
                      <div>
                        <span className="text-xs text-ink-4 uppercase font-semibold block">Monthly Due</span>
                        <span className="text-base font-extrabold text-brand">
                          ₹{g.monthlyInstallment.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs text-ink-3"> / mo</span>
                      </div>
                      <div>
                        <span className="text-xs text-ink-4 uppercase font-semibold block">Full Value</span>
                        <span className="text-base font-bold text-ink">
                          ₹{g.productPrice.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs text-ink-3"> ({g.totalMembers} mos)</span>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mb-4">
                      <div className="flex justify-between text-xs font-semibold text-ink-2 mb-1.5">
                        <span className="flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-ink-3" />
                          {g.enrolledCount} of {g.totalMembers} members joined
                        </span>
                        <span>{progress}%</span>
                      </div>
                      <div className="w-full h-2 bg-paper rounded-full overflow-hidden">
                        <div
                          className="h-full bg-brand rounded-full transition-all duration-300"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/seetu/${g.id}`}
                    className={`w-full py-2.5 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                      g.status === "ENROLLING"
                        ? "bg-brand text-white hover:bg-brand-ink"
                        : "bg-paper text-ink hover:bg-tile"
                    }`}
                  >
                    {g.status === "ENROLLING" ? "Join This Seetu" : "View Turn Schedule"}
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
