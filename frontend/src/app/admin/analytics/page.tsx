"use client";

import { useState } from "react";
import { 
  BarChart3, 
  Calendar, 
  Download, 
  Layers, 
  Package, 
  Store, 
  TrendingUp, 
  Users 
} from "lucide-react";
import { lkr } from "@/lib/format";
import { PageHeader } from "@/components/console/ConsoleShell";

export default function AdminAnalyticsPage() {
  const [timeRange, setTimeRange] = useState<"7D" | "30D" | "90D" | "1Y">("30D");

  const weeklySales = [
    { day: "Mon", amount: 48200, orders: 12 },
    { day: "Tue", amount: 62400, orders: 15 },
    { day: "Wed", amount: 51900, orders: 14 },
    { day: "Thu", amount: 74200, orders: 19 },
    { day: "Fri", amount: 89500, orders: 24 },
    { day: "Sat", amount: 112000, orders: 31 },
    { day: "Sun", amount: 98600, orders: 28 },
  ];

  const maxWeekly = Math.max(...weeklySales.map((w) => w.amount));

  const categoryLeaderboard = [
    { name: "Smartphones & Tablets", gmv: 184500, orders: 28, share: 53 },
    { name: "Cameras & Optics", gmv: 74200, orders: 14, share: 21 },
    { name: "Audio & Headphones", gmv: 48900, orders: 32, share: 14 },
    { name: "Electronic Accessories", gmv: 28400, orders: 45, share: 8 },
    { name: "Watches & Wearables", gmv: 12500, orders: 10, share: 4 },
  ];

  const topSellers = [
    { name: "ProLens Studio", gmv: 142500, orders: 34, rating: 4.9, returnRate: "0.8%" },
    { name: "AudioCraft Official", gmv: 88400, orders: 42, rating: 4.8, returnRate: "1.2%" },
    { name: "VoltCore Direct", gmv: 64200, orders: 55, rating: 4.7, returnRate: "2.1%" },
    { name: "AeroTech India", gmv: 34900, orders: 18, rating: 4.6, returnRate: "1.5%" },
  ];

  const exportReport = () => {
    const headers = "Category,GMV (INR),Orders Count,Platform Share (%)\n";
    const rows = categoryLeaderboard.map((c) => `"${c.name}",${c.gmv},${c.orders},${c.share}%`).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `marketplace_analytics_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        description="Deep-dive business intelligence: Gross Merchandise Value trends, category revenue distribution, and merchant benchmarks."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value as any)}
              className="input font-semibold text-xs py-1.5"
            >
              <option value="7D">Last 7 Days</option>
              <option value="30D">Last 30 Days</option>
              <option value="90D">Last Quarter</option>
              <option value="1Y">Full Year</option>
            </select>
            <button onClick={exportReport} className="btn btn-secondary flex items-center gap-1.5 text-xs font-semibold">
              <Download className="w-3.5 h-3.5" /> Export Report CSV
            </button>
          </div>
        }
      />

      {/* Top Level KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="card p-5">
          <p className="text-[12px] font-bold text-ink-3 uppercase tracking-wider">Total GMV</p>
          <p className="num text-3xl font-black text-ink mt-2">Rs. 536,800</p>
          <p className="text-xs text-positive font-bold mt-1">+24.2% vs prior period</p>
        </div>

        <div className="card p-5">
          <p className="text-[12px] font-bold text-ink-3 uppercase tracking-wider">Net Commission Earned</p>
          <p className="num text-3xl font-black text-emerald-700 mt-2">Rs. 26,840</p>
          <p className="text-xs text-ink-3 mt-1">5% average take rate</p>
        </div>

        <div className="card p-5">
          <p className="text-[12px] font-bold text-ink-3 uppercase tracking-wider">Average Order Value (AOV)</p>
          <p className="num text-3xl font-black text-ink mt-2">Rs. 3,754</p>
          <p className="text-xs text-ink-3 mt-1">143 total orders placed</p>
        </div>

        <div className="card p-5">
          <p className="text-[12px] font-bold text-ink-3 uppercase tracking-wider">Return / Dispute Rate</p>
          <p className="num text-3xl font-black text-emerald-700 mt-2">1.2%</p>
          <p className="text-xs text-ink-3 mt-1">Well below 3% industry threshold</p>
        </div>
      </div>

      {/* Weekly Visual Chart */}
      <div className="card p-6 mb-8 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-ink text-base">Weekly Gross Sales Trend</h3>
            <p className="text-xs text-ink-3">Daily platform volume over the trailing 7 days</p>
          </div>
          <span className="text-xs font-mono font-bold text-ink-2 bg-tile px-2 py-1 rounded border border-line">
            PEAK: Saturday ({lkr(112000)})
          </span>
        </div>

        <div className="h-56 flex items-end gap-3 sm:gap-6 pt-6 pb-2 border-b border-line px-2">
          {weeklySales.map((w) => {
            const heightPercent = Math.max(12, Math.round((w.amount / maxWeekly) * 100));
            return (
              <div key={w.day} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                <span className="text-[11px] font-bold text-ink-3 opacity-0 group-hover:opacity-100 transition-opacity num">
                  {lkr(w.amount)}
                </span>
                <div
                  style={{ height: `${heightPercent}%` }}
                  className="w-full bg-gradient-to-t from-brand to-brand/70 rounded-t-lg transition-all group-hover:brightness-110 shadow-xs"
                />
                <span className="text-xs font-bold text-ink-2">{w.day}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Category Share Leaderboard */}
        <div className="card p-5 space-y-4">
          <h3 className="font-bold text-ink text-base flex items-center gap-2">
            <Layers className="w-4 h-4 text-brand" /> Category Sales Distribution
          </h3>

          <div className="space-y-3">
            {categoryLeaderboard.map((c) => (
              <div key={c.name} className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-ink">{c.name}</span>
                  <span className="num font-bold text-ink">{lkr(c.gmv)} ({c.share}%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-tile overflow-hidden">
                  <div
                    style={{ width: `${c.share}%` }}
                    className="h-full bg-brand rounded-full"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top Performing Sellers */}
        <div className="card p-5 space-y-4">
          <h3 className="font-bold text-ink text-base flex items-center gap-2">
            <Store className="w-4 h-4 text-brand" /> Top Merchant Leaderboard
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-line text-ink-3 uppercase font-bold">
                  <th className="py-2 px-2">Store Name</th>
                  <th className="py-2 px-2">Gross Volume</th>
                  <th className="py-2 px-2">Orders</th>
                  <th className="py-2 px-2">Rating</th>
                  <th className="py-2 px-2 text-right">Return %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {topSellers.map((s, idx) => (
                  <tr key={s.name} className="hover:bg-paper/40">
                    <td className="py-2.5 px-2 font-bold text-ink flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-brand text-white flex items-center justify-center text-[10px]">
                        {idx + 1}
                      </span>
                      {s.name}
                    </td>
                    <td className="py-2.5 px-2 num font-bold text-ink">{lkr(s.gmv)}</td>
                    <td className="py-2.5 px-2 num">{s.orders}</td>
                    <td className="py-2.5 px-2 font-bold text-ink">⭐ {s.rating}</td>
                    <td className="py-2.5 px-2 text-right num text-emerald-700 font-bold">{s.returnRate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
