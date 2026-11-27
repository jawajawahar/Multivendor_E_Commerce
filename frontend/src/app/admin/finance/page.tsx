"use client";

import { useMemo, useState } from "react";
import { 
  ArrowDownRight, 
  ArrowUpRight, 
  CreditCard, 
  Download, 
  FileSpreadsheet, 
  Filter, 
  Landmark, 
  Percent, 
  Receipt, 
  RefreshCcw, 
  Search, 
  ShieldCheck, 
  TrendingUp, 
  Wallet 
} from "lucide-react";
import { useAdmin } from "@/lib/console-state";
import { lkr, formatDate } from "@/lib/format";
import { PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { StatusMark } from "@/components/ui/StatusMark";

interface FinancialTransaction {
  id: string;
  type: "ORDER_PAYMENT" | "SELLER_PAYOUT" | "REFUND" | "PLATFORM_FEE";
  referenceId: string;
  source: string;
  amount: number;
  platformCut: number;
  sellerCut: number;
  gateway: "RAZORPAY" | "STRIPE" | "UPI_AUTOPAY" | "NEFT_BANK";
  status: "SUCCESS" | "PENDING" | "REVERSED";
  date: string;
}

const MOCK_FINANCE_TRANSACTIONS: FinancialTransaction[] = [
  {
    id: "TXN-88401",
    type: "ORDER_PAYMENT",
    referenceId: "ORD-501",
    source: "Karthik Rajan",
    amount: 18641,
    platformCut: 932,
    sellerCut: 17709,
    gateway: "RAZORPAY",
    status: "SUCCESS",
    date: new Date(Date.now() - 3600000 * 3).toISOString(),
  },
  {
    id: "TXN-88400",
    type: "SELLER_PAYOUT",
    referenceId: "SETTLE-904",
    source: "ProLens Studio",
    amount: 35400,
    platformCut: 0,
    sellerCut: 35400,
    gateway: "NEFT_BANK",
    status: "SUCCESS",
    date: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
  {
    id: "TXN-88399",
    type: "ORDER_PAYMENT",
    referenceId: "ORD-500",
    source: "Priya Sundaram",
    amount: 12099,
    platformCut: 600,
    sellerCut: 11499,
    gateway: "UPI_AUTOPAY",
    status: "SUCCESS",
    date: new Date(Date.now() - 86400000 * 1.5).toISOString(),
  },
  {
    id: "TXN-88398",
    type: "REFUND",
    referenceId: "DISP-108",
    source: "Anand Verma",
    amount: 2899,
    platformCut: -145,
    sellerCut: -2754,
    gateway: "RAZORPAY",
    status: "SUCCESS",
    date: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: "TXN-88397",
    type: "ORDER_PAYMENT",
    referenceId: "ORD-499",
    source: "Divya Meenakshi",
    amount: 4299,
    platformCut: 215,
    sellerCut: 4084,
    gateway: "STRIPE",
    status: "SUCCESS",
    date: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: "TXN-88396",
    type: "SELLER_PAYOUT",
    referenceId: "SETTLE-902",
    source: "AudioCraft Official",
    amount: 18200,
    platformCut: 0,
    sellerCut: 18200,
    gateway: "NEFT_BANK",
    status: "PENDING",
    date: new Date(Date.now() - 86400000 * 4).toISOString(),
  }
];

export default function AdminFinancePage() {
  const { subOrders, settlements } = useAdmin();
  const [filter, setFilter] = useState<"ALL" | "PAYMENTS" | "PAYOUTS" | "REFUNDS">("ALL");
  const [search, setSearch] = useState("");

  const transactions = MOCK_FINANCE_TRANSACTIONS;

  // Aggregate metrics
  const totalGmv = 348500;
  const platformRevenue = Math.round(totalGmv * 0.05); // 5% fee
  const sellerEarnings = totalGmv - platformRevenue;
  const pendingSettlement = 42600;
  const processedPayouts = 286400;

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      const matchFilter =
        filter === "ALL" ||
        (filter === "PAYMENTS" && t.type === "ORDER_PAYMENT") ||
        (filter === "PAYOUTS" && t.type === "SELLER_PAYOUT") ||
        (filter === "REFUNDS" && t.type === "REFUND");

      const q = search.toLowerCase().trim();
      const matchSearch =
        !q ||
        t.id.toLowerCase().includes(q) ||
        t.referenceId.toLowerCase().includes(q) ||
        t.source.toLowerCase().includes(q) ||
        t.gateway.toLowerCase().includes(q);

      return matchFilter && matchSearch;
    });
  }, [transactions, filter, search]);

  const counts = useMemo(() => ({
    all: transactions.length,
    payments: transactions.filter((t) => t.type === "ORDER_PAYMENT").length,
    payouts: transactions.filter((t) => t.type === "SELLER_PAYOUT").length,
    refunds: transactions.filter((t) => t.type === "REFUND").length,
  }), [transactions]);

  const exportCSV = () => {
    const headers = "Transaction ID,Type,Reference ID,Party / Source,Gross Amount (INR),Platform Commission (INR),Seller Net (INR),Gateway,Status,Date\n";
    const rows = filtered.map((t) => 
      `${t.id},${t.type},${t.referenceId},"${t.source}",${t.amount},${t.platformCut},${t.sellerCut},${t.gateway},${t.status},${formatDate(t.date)}`
    ).join("\n");
    const blob = new Blob([headers + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `marketplace_financial_statement_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <>
      <PageHeader
        title="Finance & Accounting"
        description="Comprehensive accounting ledger: Gross Merchandise Value (GMV), 5% platform commission yield, seller disbursements, and tax reporting."
        actions={
          <button onClick={exportCSV} className="btn btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Download Statement CSV
          </button>
        }
      />

      {/* KPI Financial Overview Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="card p-5 border-l-4 border-l-brand">
          <p className="text-[13px] font-bold text-ink-3 uppercase tracking-wider">Gross Merchandise Value (GMV)</p>
          <p className="num text-3xl font-black text-ink mt-2">{lkr(totalGmv)}</p>
          <p className="text-xs text-positive font-bold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" /> +18.4% month-over-month
          </p>
        </div>

        <div className="card p-5 border-l-4 border-l-emerald-600">
          <p className="text-[13px] font-bold text-ink-3 uppercase tracking-wider">Platform Net Revenue (5%)</p>
          <p className="num text-3xl font-black text-emerald-700 mt-2">{lkr(platformRevenue)}</p>
          <p className="text-xs text-ink-3 mt-1">Platform commissions & fees</p>
        </div>

        <div className="card p-5 border-l-4 border-l-indigo-600">
          <p className="text-[13px] font-bold text-ink-3 uppercase tracking-wider">Disbursed to Sellers</p>
          <p className="num text-3xl font-black text-indigo-900 mt-2">{lkr(processedPayouts)}</p>
          <p className="text-xs text-ink-3 mt-1">Completed NEFT / IMPS transfers</p>
        </div>

        <div className="card p-5 border-l-4 border-l-amber-500">
          <p className="text-[13px] font-bold text-ink-3 uppercase tracking-wider">Pending Settlements</p>
          <p className="num text-3xl font-black text-amber-700 mt-2">{lkr(pendingSettlement)}</p>
          <p className="text-xs text-amber-800 font-semibold mt-1">Ready for weekly payout approval</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs
        value={filter}
        onChange={setFilter}
        items={[
          { id: "ALL", label: "All Transactions", count: counts.all },
          { id: "PAYMENTS", label: "Buyer Payments", count: counts.payments },
          { id: "PAYOUTS", label: "Seller Disbursements", count: counts.payouts },
          { id: "REFUNDS", label: "Refund Transactions", count: counts.refunds },
        ]}
      />

      {/* Search */}
      <div className="mb-6 flex gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-3 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by transaction ID, order ref, customer, store or gateway…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-10"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-line bg-tile/40 text-[12px] uppercase font-bold text-ink-3 tracking-wider">
                <th className="py-3 px-4">Txn ID</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Reference</th>
                <th className="py-3 px-4">Party / Source</th>
                <th className="py-3 px-4">Gross Amount</th>
                <th className="py-3 px-4">Commission</th>
                <th className="py-3 px-4">Gateway</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-ink-3">
                    No financial records matching your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-paper/50 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-ink">
                      {t.id}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded tracking-wider uppercase ${
                        t.type === "ORDER_PAYMENT"
                          ? "bg-emerald-100 text-emerald-800"
                          : t.type === "SELLER_PAYOUT"
                          ? "bg-indigo-100 text-indigo-800"
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        {t.type.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-ink-2 font-semibold">
                      {t.referenceId}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-ink">
                      {t.source}
                    </td>
                    <td className="py-3.5 px-4 num font-black text-ink whitespace-nowrap">
                      {t.type === "REFUND" ? `-${lkr(t.amount)}` : lkr(t.amount)}
                    </td>
                    <td className="py-3.5 px-4 num font-bold text-emerald-700 whitespace-nowrap">
                      {t.platformCut !== 0 ? lkr(t.platformCut) : "—"}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-bold text-ink-2">
                      {t.gateway}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <StatusMark tone={t.status === "SUCCESS" ? "positive" : "warning"}>
                        {t.status}
                      </StatusMark>
                    </td>
                    <td className="py-3.5 px-4 text-right text-ink-2 text-xs whitespace-nowrap">
                      {formatDate(t.date)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
