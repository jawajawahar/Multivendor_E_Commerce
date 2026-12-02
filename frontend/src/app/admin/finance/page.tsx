"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import { api, errorMessage } from "@/lib/api";
import { lkr, formatDate } from "@/lib/format";
import { Order, Settlement } from "@/lib/types";
import { ActionError, LoadState, PageHeader, Tabs } from "@/components/console/ConsoleShell";
import { StatusMark } from "@/components/ui/StatusMark";

interface FinancialTransaction {
  id: string;
  type: "ORDER_PAYMENT" | "SELLER_PAYOUT" | "REFUND" | "PLATFORM_FEE";
  referenceId: string;
  source: string;
  amount: number;
  platformCut: number;
  sellerCut: number;
  gateway: string;
  status: "SUCCESS" | "PENDING" | "REVERSED";
  date: string;
}

export default function AdminFinancePage() {
  const { stores, subOrders, settlements, disputes, storeName, loading: adminLoading, error: adminError, reload: reloadAdmin } = useAdmin();
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [filter, setFilter] = useState<"ALL" | "PAYMENTS" | "PAYOUTS" | "REFUNDS">("ALL");
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [ordersRes, paymentsRes] = await Promise.all([
        api.allOrders().catch(() => []),
        api.allPayments().catch(() => []),
      ]);
      setOrders(Array.isArray(ordersRes) ? ordersRes : []);
      setPayments(Array.isArray(paymentsRes) ? paymentsRes : []);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const reloadAll = async () => {
    await Promise.all([loadData(), reloadAdmin()]);
  };

  // Build real financial transactions from live orders, payouts, and disputes
  const transactions = useMemo<FinancialTransaction[]>(() => {
    const list: FinancialTransaction[] = [];
    const paymentMap = new Map<number, any>();
    for (const p of payments) {
      if (p.orderId) paymentMap.set(Number(p.orderId), p);
    }

    // 1. Live Order Payments (Customer captured payments)
    for (const o of orders) {
      const p = paymentMap.get(o.id);
      const commission = (o.subOrders || []).reduce((sum, s) => sum + (s.commission || 0), 0);
      const effectiveCommission = commission > 0 ? commission : Math.round(o.total * 0.1);
      const sellerCut = Math.max(0, o.total - effectiveCommission);
      const gateway = p?.paymentProvider === "CARD" ? "STRIPE" : (p?.paymentProvider || "CARD_GATEWAY");

      list.push({
        id: p?.transactionId || `TXN-ORD-${o.id}`,
        type: "ORDER_PAYMENT",
        referenceId: o.orderNumber,
        source: o.customerName || "Registered Buyer",
        amount: o.total,
        platformCut: effectiveCommission,
        sellerCut: sellerCut,
        gateway: gateway,
        status: "SUCCESS",
        date: o.createdAt || new Date().toISOString(),
      });
    }

    // 2. Live Seller Disbursements (Settlements)
    for (const s of settlements) {
      list.push({
        id: `TXN-SETTLE-${s.id}`,
        type: "SELLER_PAYOUT",
        referenceId: s.statementNumber || `STMT-${s.id}`,
        source: storeName(s.vendorId) || `Store #${s.vendorId}`,
        amount: s.netPayout,
        platformCut: s.commission,
        sellerCut: s.netPayout,
        gateway: s.bankReference ? "NEFT_BANK" : "BANK_TRANSFER",
        status: s.status === "SETTLED" ? "SUCCESS" : "PENDING",
        date: s.paidAt || s.createdAt || s.periodEnd || new Date().toISOString(),
      });
    }

    // 3. Live Refunds (from Disputes)
    for (const d of disputes) {
      if (d.status === "RESOLVED_BUYER_FAVORED") {
        list.push({
          id: `TXN-REF-${d.id}`,
          type: "REFUND",
          referenceId: d.disputeNumber || `DISP-${d.id}`,
          source: `Order #${d.orderId} (Customer #${d.customerId})`,
          amount: d.amount,
          platformCut: -Math.round(d.amount * 0.1),
          sellerCut: -Math.round(d.amount * 0.9),
          gateway: "STRIPE",
          status: "SUCCESS",
          date: d.createdAt || new Date().toISOString(),
        });
      }
    }

    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [orders, payments, settlements, disputes, storeName]);

  // Aggregate real metrics
  const totalGmv = useMemo(() => orders.reduce((sum, o) => sum + o.total, 0), [orders]);

  const platformRevenue = useMemo(() => {
    const orderCommissions = orders.reduce((sum, o) => {
      const comm = (o.subOrders || []).reduce((c, s) => c + (s.commission || 0), 0);
      return sum + (comm > 0 ? comm : Math.round(o.total * 0.1));
    }, 0);
    const refundedCommissions = disputes
      .filter((d) => d.status === "RESOLVED_BUYER_FAVORED")
      .reduce((sum, d) => sum + Math.round(d.amount * 0.1), 0);
    return Math.max(0, orderCommissions - refundedCommissions);
  }, [orders, disputes]);

  const processedPayouts = useMemo(() => {
    return settlements
      .filter((s) => s.status === "SETTLED")
      .reduce((sum, s) => sum + s.netPayout, 0);
  }, [settlements]);

  const pendingSettlement = useMemo(() => {
    const pendingStmts = settlements
      .filter((s) => s.status !== "SETTLED")
      .reduce((sum, s) => sum + s.netPayout, 0);

    const billedGross = settlements.reduce((sum, s) => sum + s.grossSales, 0);
    const deliveredGross = subOrders
      .filter((s) => s.status === "DELIVERED" || s.status === "COMPLETED")
      .reduce((sum, s) => sum + s.vendorEarnings, 0);
    const unbilledDelivered = Math.max(0, deliveredGross - billedGross);

    return pendingStmts + unbilledDelivered;
  }, [settlements, subOrders]);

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
    const headers = "Transaction ID,Type,Reference ID,Party / Source,Gross Amount (LKR),Platform Commission (LKR),Seller Net (LKR),Gateway,Status,Date\n";
    const rows = filtered.map((t) => 
      `${t.id},${t.type},${t.referenceId},"${t.source.replace(/"/g, '""')}",${t.amount},${t.platformCut},${t.sellerCut},${t.gateway},${t.status},${formatDate(t.date)}`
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
        description="Comprehensive accounting ledger: Gross Merchandise Value (GMV), 10% platform commission yield, seller disbursements, and real-time transaction reporting."
        actions={
          <button onClick={exportCSV} className="btn btn-secondary flex items-center gap-2">
            <Download className="w-4 h-4" /> Download Statement CSV
          </button>
        }
      />

      <LoadState loading={loading || adminLoading} error={error || adminError} onRetry={reloadAll}>
        {/* KPI Financial Overview Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="card p-5 border-l-4 border-l-brand">
            <p className="text-[13px] font-bold text-ink-3 uppercase tracking-wider">Gross Merchandise Value (GMV)</p>
            <p className="num text-3xl font-black text-ink mt-2">{lkr(totalGmv)}</p>
            <p className="text-xs text-ink-3 font-semibold mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-positive" /> {orders.length} real buyer orders
            </p>
          </div>

          <div className="card p-5 border-l-4 border-l-emerald-600">
            <p className="text-[13px] font-bold text-ink-3 uppercase tracking-wider">Platform Net Revenue</p>
            <p className="num text-3xl font-black text-emerald-700 mt-2">{lkr(platformRevenue)}</p>
            <p className="text-xs text-ink-3 mt-1">Automated platform commissions & fees</p>
          </div>

          <div className="card p-5 border-l-4 border-l-indigo-600">
            <p className="text-[13px] font-bold text-ink-3 uppercase tracking-wider">Disbursed to Sellers</p>
            <p className="num text-3xl font-black text-indigo-900 mt-2">{lkr(processedPayouts)}</p>
            <p className="text-xs text-ink-3 mt-1">Completed bank & NEFT payouts</p>
          </div>

          <div className="card p-5 border-l-4 border-l-amber-500">
            <p className="text-[13px] font-bold text-ink-3 uppercase tracking-wider">Pending Settlements</p>
            <p className="num text-3xl font-black text-amber-700 mt-2">{lkr(pendingSettlement)}</p>
            <p className="text-xs text-amber-800 font-semibold mt-1">Awaiting delivery or payout approval</p>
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
                      {transactions.length === 0
                        ? "No financial transactions recorded yet. Live transactions appear as orders and payouts are processed."
                        : "No financial records matching your filters."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((t) => (
                    <tr key={t.id} className="hover:bg-paper/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-ink text-xs">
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
                      <td className="py-3.5 px-4 font-mono text-ink-2 font-semibold text-xs">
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
      </LoadState>
    </>
  );
}
